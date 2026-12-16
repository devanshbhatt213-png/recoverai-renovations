import { motion, useReducedMotion } from 'motion/react'

import { Reveal } from './motion'

const CADENCE = [
  { day: 'Day 2', title: 'Check in', copy: 'A light note while the visit is still fresh.' },
  { day: 'Day 5', title: 'Add something useful', copy: 'A drawing, a finish option, a clearer timeline.' },
  { day: 'Day 12', title: 'Ask for a clear answer', copy: 'A yes or a no. Both free up your schedule.' },
]

export function LeakSection() {
  const reduced = useReducedMotion()
  const draw = reduced
    ? {}
    : {
        initial: { pathLength: 0 },
        whileInView: { pathLength: 1 },
        viewport: { once: true, margin: '-80px' },
      }

  return (
    <section className="leak section" id="why" aria-labelledby="leak-title">
      <div className="container leak-grid">
        <div className="leak-copy">
          <Reveal>
            <p className="section-kicker">
              <span>01</span>
              Where quotes go quiet
            </p>
          </Reveal>
          <Reveal delay={0.05}>
            <h2 className="display-lg" id="leak-title">
              The best quote does not always win.
              <span className="leak-soft"> The one that stays in the room does.</span>
            </h2>
          </Reveal>
          <Reveal delay={0.1}>
            <div className="leak-body">
              <p>
                You did the visit. You measured twice, priced it properly and sent a clear quotation. Then the house went quiet.
              </p>
              <p>
                Usually the work was not wrong. Nobody simply asked again. A quote has no memory. RecoverAI does.
              </p>
            </div>
          </Reveal>
        </div>

        <Reveal delay={0.12} className="leak-visual">
          <div className="leak-board">
            <div className="leak-board-head">
              <div>
                <span className="leak-board-label">Reply likelihood · Q-1048</span>
                <strong>$42,500 kitchen &amp; extension</strong>
              </div>
              <span className="leak-board-tag">21-day view</span>
            </div>

            <svg viewBox="0 0 560 288" className="leak-chart" role="img" aria-label="A quote with no follow-up loses reply likelihood over 21 days. With follow-ups on day 2, 5 and 12, reply likelihood stays high and the quote is accepted.">
              <defs>
                <linearGradient id="leak-recovery-fill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#4D8BFF" stopOpacity="0.26" />
                  <stop offset="100%" stopColor="#4D8BFF" stopOpacity="0" />
                </linearGradient>
              </defs>

              {[64, 128, 192].map((y) => (
                <line key={y} x1="34" x2="532" y1={y} y2={y} stroke="rgba(242,238,228,0.08)" strokeDasharray="2 6" />
              ))}
              {[
                { x: 44, label: 'Day 0' },
                { x: 150, label: 'Day 2' },
                { x: 266, label: 'Day 5' },
                { x: 404, label: 'Day 12' },
                { x: 524, label: 'Day 21' },
              ].map((tick) => (
                <g key={tick.label}>
                  <line x1={tick.x} x2={tick.x} y1="38" y2="246" stroke="rgba(242,238,228,0.06)" />
                  <text x={tick.x} y="272" textAnchor="middle" className="leak-axis">
                    {tick.label}
                  </text>
                </g>
              ))}

              {/* No follow-up: the quiet decay */}
              <motion.path
                d="M44 64 C 120 76, 160 148, 266 178 S 430 228, 524 238"
                fill="none"
                stroke="rgba(242,238,228,0.28)"
                strokeWidth="2"
                strokeDasharray="1 0"
                {...(reduced ? {} : { initial: { pathLength: 0 }, whileInView: { pathLength: 1 }, viewport: { once: true, margin: '-80px' }, transition: { duration: 1.7, ease: [0.3, 0, 0.2, 1] } })}
              />

              {/* With RecoverAI: the recovery curve */}
              <motion.path
                d="M44 64 C 100 66, 112 50, 150 48 S 220 54, 266 44 S 340 28, 404 26 S 480 22, 524 20 L 524 246 L 44 246 Z"
                fill="url(#leak-recovery-fill)"
                {...(reduced ? {} : { initial: { opacity: 0 }, whileInView: { opacity: 1 }, viewport: { once: true }, transition: { duration: 0.8, delay: 0.9 } })}
              />
              <motion.path
                d="M44 64 C 100 66, 112 50, 150 48 S 220 54, 266 44 S 340 28, 404 26 S 480 22, 524 20"
                fill="none"
                stroke="#6FA2FF"
                strokeWidth="3"
                strokeLinecap="round"
                {...draw}
                transition={{ duration: 1.7, ease: [0.3, 0, 0.2, 1] }}
              />

              {[
                { x: 44, y: 64, label: 'Quote sent', blue: true },
                { x: 150, y: 48, label: 'Check-in' },
                { x: 266, y: 44, label: 'Useful nudge' },
                { x: 404, y: 26, label: 'Clear ask' },
                { x: 524, y: 20, label: 'Accepted', blue: true },
              ].map((point, index) => (
                <motion.g
                  key={point.label}
                  initial={reduced ? false : { opacity: 0, scale: 0.7 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.25 + index * 0.26, duration: 0.35 }}
                  style={{ transformOrigin: `${point.x}px ${point.y}px` }}
                >
                  <circle cx={point.x} cy={point.y} r={point.blue ? 7 : 5.5} fill="#0B0C10" stroke={point.blue ? '#F2EEE4' : '#6FA2FF'} strokeWidth="2.5" />
                  <text
                    x={point.x}
                    y={point.y - 18}
                    textAnchor={point.x > 480 ? 'end' : point.x < 60 ? 'start' : 'middle'}
                    className="leak-point"
                  >
                    {point.label}
                  </text>
                </motion.g>
              ))}

              <g>
                <circle cx="524" cy="238" r="4.5" fill="#0B0C10" stroke="rgba(242,238,228,0.35)" strokeWidth="2" />
                <text x="510" y="226" textAnchor="end" className="leak-point leak-point-muted">
                  Gone quiet
                </text>
              </g>
            </svg>

            <div className="leak-board-legend">
              <span>
                <i className="legend-swatch legend-line-blue" /> With follow-ups
              </span>
              <span>
                <i className="legend-swatch legend-dash" /> No follow-up
              </span>
            </div>
          </div>
        </Reveal>
      </div>

      <div className="container">
        <div className="cadence">
          {CADENCE.map((item, index) => (
            <Reveal key={item.day} delay={index * 0.06} className="cadence-item">
              <span className="cadence-day">{item.day}</span>
              <div>
                <h3>{item.title}</h3>
                <p>{item.copy}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}
