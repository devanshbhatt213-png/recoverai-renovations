import { ArrowUpRight } from 'lucide-react'
import { Suspense, lazy, useEffect, useRef, useState, type CSSProperties } from 'react'
import { Link } from 'react-router'

import { CountUp } from '../components/charts'
import { usePrefersReducedMotion } from '../components/ui'
import { cad } from '../lib/format'
import { Reveal } from './motion'

const VisualiserScene = lazy(() => import('../../three/VisualiserScene'))

const SCOPE = [
  { label: 'Rear extension', meta: '2.3 × 2.6 m · shell and roof', at: 14 },
  { label: 'Glazed kitchen wall', meta: '3.0 m aluminium slider', at: 30 },
  { label: 'Upper floor', meta: 'Bedroom and bathroom', at: 44 },
  { label: 'Pergola and plunge pool', meta: 'South-west garden', at: 72 },
]

const STAGE_LABELS = [
  { at: 0, label: 'Existing layout' },
  { at: 35, label: 'Extension and glazing' },
  { at: 62, label: 'Upper floor added' },
  { at: 86, label: 'Garden and pool' },
]

export function VisualiserSection() {
  const reduced = usePrefersReducedMotion()
  const containerRef = useRef<HTMLDivElement>(null)
  const [progress, setProgress] = useState(55)
  const [shouldMount, setShouldMount] = useState(false)
  const [inView, setInView] = useState(false)

  useEffect(() => {
    const node = containerRef.current
    if (!node || typeof IntersectionObserver === 'undefined') {
      setShouldMount(true)
      setInView(true)
      return
    }
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0]
        if (!entry) return
        setInView(entry.isIntersecting)
        if (entry.isIntersecting) setShouldMount(true)
      },
      { rootMargin: '160px 0px', threshold: 0.02 },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  const value = Math.round((progress / 100) * 42500)
  const stage = [...STAGE_LABELS].reverse().find((item) => progress >= item.at) ?? STAGE_LABELS[0]

  return (
    <section className="visualiser-section section" id="visualiser" aria-labelledby="visualiser-title">
      <div className="container vis-grid">
        <div className="vis-copy">
          <Reveal>
            <p className="section-kicker">
              <span>04</span>
              Project visualiser
            </p>
          </Reveal>
          <Reveal delay={0.05}>
            <h2 className="display-lg" id="visualiser-title">
              Show them what they are buying.
            </h2>
          </Reveal>
          <Reveal delay={0.1}>
            <div className="vis-body">
              <p>
                Most quotes arrive as a PDF and a number. The customer has to imagine the extension, the glazing and the garden on their own.
              </p>
              <p>
                Drag the timeline to turn a one-storey house into the proposal. The scope list and the quote value move with the model.
              </p>
            </div>
          </Reveal>

          <Reveal delay={0.14}>
            <ul className="vis-scope">
              {SCOPE.map((item) => {
                const on = progress >= item.at
                return (
                  <li key={item.label} className={on ? 'is-on' : ''}>
                    <span className="vis-scope-mark" aria-hidden="true">
                      <i />
                    </span>
                    <span className="vis-scope-label">{item.label}</span>
                    <span className="vis-scope-meta">{on ? item.meta : 'Not in scope yet'}</span>
                  </li>
                )
              })}
            </ul>
          </Reveal>

          <Reveal delay={0.18}>
            <div className="vis-actions">
              <Link to="/designer" className="btn btn-primary">
                Open the 3D home designer
                <ArrowUpRight size={15} />
              </Link>
              <Link to="/app" className="text-link">
                Build a quote like this
                <ArrowUpRight size={15} />
              </Link>
            </div>
          </Reveal>
        </div>

        <Reveal delay={0.1} className="vis-card-wrap">
          <div className="vis-card">
            <header className="vis-card-head">
              <div>
                <span className="vis-eyebrow">Proposed works · 18 Raleigh Avenue, Toronto</span>
                <strong>{stage.label}</strong>
              </div>
              <div className="vis-value">
                <span>Scope value</span>
                <strong>
                  <CountUp value={value} format={cad} />
                </strong>
              </div>
            </header>

            <div className="vis-canvas" ref={containerRef}>
              {shouldMount ? (
                <Suspense
                  fallback={
                    <div className="vis-loader" role="status">
                      <span>Building the model</span>
                    </div>
                  }
                >
                  <VisualiserScene progress={progress / 100} active={inView} reduced={reduced} />
                </Suspense>
              ) : (
                <div className="vis-loader">
                  <span>Building the model</span>
                </div>
              )}
              <div className="vis-badge" aria-hidden="true">
                <span className="vis-badge-dot" />
                Interactive project model
              </div>
              <div className="vis-steps" aria-hidden="true">
                <span>Existing</span>
                <span>Proposed</span>
              </div>
            </div>

            <div className="vis-controls">
              <div className="vis-slider-wrap">
                <input
                  id="renovation-progress"
                  className="vis-slider"
                  type="range"
                  min="0"
                  max="100"
                  step="1"
                  value={progress}
                  onChange={(event) => setProgress(Number(event.target.value))}
                  aria-label="Renovation timeline: drag from existing layout to proposed works"
                  aria-valuetext={`${progress}% proposed. ${stage.label}. Scope value ${cad(value)}.`}
                  style={{ '--progress': `${progress}%` } as CSSProperties}
                />
                <div className="vis-ticks" aria-hidden="true">
                  <span>Existing</span>
                  <span>Extension</span>
                  <span>Upper floor</span>
                  <span>Garden</span>
                </div>
              </div>
              <div className="vis-quick">
                <button type="button" onClick={() => setProgress(0)} aria-pressed={progress === 0}>
                  Before
                </button>
                <button type="button" onClick={() => setProgress(100)} aria-pressed={progress === 100}>
                  After
                </button>
              </div>
            </div>

            <footer className="vis-card-foot">
              <span>Extension · 345 sq ft</span>
              <span>Schedule · 10 weeks</span>
              <span>Quote Q-1048</span>
            </footer>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
