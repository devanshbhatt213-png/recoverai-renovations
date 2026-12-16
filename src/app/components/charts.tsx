import { useEffect, useMemo, useRef, useState } from 'react'

import { cad, compactCad } from '../lib/format'
import type { Quote } from '../lib/types'
import { usePrefersReducedMotion } from './ui'

/* Count from the previous value to the new one. Reduced-motion users see the
   number immediately. */
export function useCountUp(target: number, duration = 700): number {
  const reduced = usePrefersReducedMotion()
  const [display, setDisplay] = useState(reduced ? target : 0)
  const fromRef = useRef(reduced ? target : 0)

  useEffect(() => {
    if (reduced) {
      fromRef.current = target
      setDisplay(target)
      return
    }
    const from = fromRef.current
    const start = performance.now()
    let frame = 0
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration)
      const eased = 1 - Math.pow(1 - t, 3)
      const value = from + (target - from) * eased
      fromRef.current = value
      setDisplay(value)
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [target, duration, reduced])

  return reduced ? target : display
}

export function CountUp({
  value,
  format = (n: number) => String(Math.round(n)),
}: {
  value: number
  format?: (n: number) => string
}) {
  const display = useCountUp(value)
  return <>{format(display)}</>
}

export function Ring({
  value,
  size = 72,
  stroke = 6,
  label,
}: {
  value: number
  size?: number
  stroke?: number
  label?: string
}) {
  const reduced = usePrefersReducedMotion()
  const safe = Math.max(0, Math.min(100, value))
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  const offset = circumference * (1 - safe / 100)
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="rgba(242,238,228,0.1)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--color-blue)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ transition: reduced ? 'none' : 'stroke-dashoffset 0.7s cubic-bezier(0.22,1,0.36,1)' }}
        />
      </svg>
      <span className="ring-value">{label ?? `${safe}%`}</span>
    </div>
  )
}

export function Sparkline({ values, width = 96, height = 30 }: { values: number[]; width?: number; height?: number }) {
  const safeValues = values.length > 1 ? values : [0, ...values, 1]
  const max = Math.max(...safeValues, 1)
  const min = Math.min(...safeValues, 0)
  const span = max - min || 1
  const points = safeValues.map((value, index) => {
    const x = (index / (safeValues.length - 1)) * width
    const y = height - 3 - ((value - min) / span) * (height - 6)
    return `${x.toFixed(1)},${y.toFixed(1)}`
  })
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="sparkline" aria-hidden="true">
      <polyline points={points.join(' ')} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/* ------------------------------------------------------------------ */
/* Revenue chart: quoted value (bars) against accepted value (line).   */
/* Plain SVG, no chart library. Hover or focus a month to read values.  */
/* ------------------------------------------------------------------ */

interface MonthPoint {
  key: string
  label: string
  quoted: number
  accepted: number
}

export function RevenueChart({ quotes }: { quotes: Quote[] }) {
  const [active, setActive] = useState<number | null>(null)
  const width = 720
  const height = 286
  const pad = { top: 26, right: 18, bottom: 40, left: 48 }
  const plotW = width - pad.left - pad.right
  const plotH = height - pad.top - pad.bottom

  const months = useMemo<MonthPoint[]>(() => {
    const now = new Date()
    const points: MonthPoint[] = []
    for (let offset = 5; offset >= 0; offset -= 1) {
      const date = new Date(now.getFullYear(), now.getMonth() - offset, 1)
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
      points.push({
        key,
        label: new Intl.DateTimeFormat('en-CA', { month: 'short' }).format(date),
        quoted: 0,
        accepted: 0,
      })
    }
    const byKey = new Map(points.map((point) => [point.key, point]))
    for (const quote of quotes) {
      if (quote.status !== 'Draft' && quote.sentDate) {
        const bucket = byKey.get(quote.sentDate.slice(0, 7))
        if (bucket) bucket.quoted += quote.amount
      }
      if (quote.status === 'Accepted' && quote.respondedAt) {
        const bucket = byKey.get(quote.respondedAt.slice(0, 7))
        if (bucket) bucket.accepted += quote.amount
      }
    }
    return points
  }, [quotes])

  const maxValue = Math.max(...months.map((month) => Math.max(month.quoted, month.accepted)), 10_000)
  const ceiling = Math.ceil(maxValue / 20_000) * 20_000
  const slot = plotW / months.length
  const barWidth = Math.min(38, slot * 0.32)
  const xFor = (index: number) => pad.left + slot * index + slot / 2
  const yFor = (value: number) => pad.top + plotH - (value / ceiling) * plotH
  const acceptedPath = months.map((month, index) => `${index === 0 ? 'M' : 'L'}${xFor(index).toFixed(1)},${yFor(month.accepted).toFixed(1)}`).join(' ')
  const areaPath = `${acceptedPath} L${xFor(months.length - 1).toFixed(1)},${(pad.top + plotH).toFixed(1)} L${xFor(0).toFixed(1)},${(pad.top + plotH).toFixed(1)} Z`
  const ticks = [0, 0.5, 1].map((ratio) => ({ value: ceiling * ratio, y: pad.top + plotH - plotH * ratio }))
  const activePoint = active !== null ? months[active] : null

  return (
    <div className="chart-wrap">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="chart-svg"
        role="img"
        aria-label="Quoted value and accepted revenue over the last six months"
        onMouseLeave={() => setActive(null)}
      >
        <defs>
          <linearGradient id="accepted-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#4D8BFF" stopOpacity="0.26" />
            <stop offset="100%" stopColor="#4D8BFF" stopOpacity="0" />
          </linearGradient>
        </defs>

        {ticks.map((tick) => (
          <g key={tick.value}>
            <line x1={pad.left} x2={width - pad.right} y1={tick.y} y2={tick.y} stroke="rgba(242,238,228,0.08)" strokeDasharray="2 5" />
            <text x={pad.left - 10} y={tick.y + 4} textAnchor="end" className="chart-axis-label">
              {compactCad(tick.value)}
            </text>
          </g>
        ))}

        <path d={areaPath} fill="url(#accepted-area)" />

        {months.map((month, index) => {
          const x = xFor(index)
          const y = yFor(month.quoted)
          const isActive = active === index
          return (
            <g
              key={month.key}
              tabIndex={0}
              role="button"
              aria-label={`${month.label}: quoted ${cad(month.quoted)}, accepted ${cad(month.accepted)}`}
              onMouseEnter={() => setActive(index)}
              onFocus={() => setActive(index)}
              onBlur={() => setActive(null)}
              className="chart-month"
            >
              <rect x={pad.left + slot * index} y={pad.top} width={slot} height={plotH} fill="transparent" />
              <rect
                x={x - barWidth / 2}
                y={y}
                width={barWidth}
                height={Math.max(1, pad.top + plotH - y)}
                rx="4"
                fill={isActive ? 'rgba(242,238,228,0.3)' : 'rgba(242,238,228,0.12)'}
                style={{ transition: 'fill 0.2s ease' }}
              />
              <text x={x} y={height - 14} textAnchor="middle" className={`chart-axis-label ${isActive ? 'is-active' : ''}`}>
                {month.label}
              </text>
            </g>
          )
        })}

        <path d={acceptedPath} fill="none" stroke="#4D8BFF" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round" />
        {months.map((month, index) => (
          <circle
            key={month.key}
            cx={xFor(index)}
            cy={yFor(month.accepted)}
            r={active === index ? 5 : 3.2}
            fill="#0E1015"
            stroke="#4D8BFF"
            strokeWidth="2.4"
            style={{ transition: 'r 0.18s ease' }}
          />
        ))}

        {activePoint && active !== null && (
          <g pointerEvents="none">
            <line
              x1={xFor(active)}
              x2={xFor(active)}
              y1={pad.top}
              y2={pad.top + plotH}
              stroke="rgba(242,238,228,0.2)"
              strokeDasharray="3 4"
            />
            {(() => {
              const boxW = 152
              const boxH = 64
              const rawX = xFor(active) + 14
              const boxX = Math.min(width - pad.right - boxW, Math.max(pad.left, rawX + boxW > width - pad.right ? xFor(active) - boxW - 14 : rawX))
              const boxY = pad.top + 4
              return (
                <g>
                  <rect x={boxX} y={boxY} width={boxW} height={boxH} rx="8" fill="#171B23" stroke="rgba(242,238,228,0.14)" />
                  <text x={boxX + 12} y={boxY + 20} className="chart-tip-title">
                    {activePoint.label} 2026
                  </text>
                  <circle cx={boxX + 16} cy={boxY + 36} r="3" fill="rgba(242,238,228,0.4)" />
                  <text x={boxX + 26} y={boxY + 40} className="chart-tip-row">
                    Quoted {cad(activePoint.quoted)}
                  </text>
                  <circle cx={boxX + 16} cy={boxY + 52} r="3" fill="#4D8BFF" />
                  <text x={boxX + 26} y={boxY + 56} className="chart-tip-row">
                    Accepted {cad(activePoint.accepted)}
                  </text>
                </g>
              )
            })()}
          </g>
        )}
      </svg>
      <div className="chart-legend">
        <span className="legend-item">
          <i className="legend-swatch legend-bar" /> Value quoted
        </span>
        <span className="legend-item">
          <i className="legend-swatch legend-line" /> Accepted revenue
        </span>
      </div>
      <table className="sr-only">
        <caption>Quoted value and accepted revenue by month</caption>
        <thead>
          <tr>
            <th>Month</th>
            <th>Quoted</th>
            <th>Accepted</th>
          </tr>
        </thead>
        <tbody>
          {months.map((month) => (
            <tr key={month.key}>
              <td>{month.label}</td>
              <td>{cad(month.quoted)}</td>
              <td>{cad(month.accepted)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
