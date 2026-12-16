import { motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform } from 'motion/react'
import { useRef, useState } from 'react'

import { Reveal } from './motion'

const STEPS = [
  {
    no: '01',
    day: 'Day 0',
    title: 'Capture the enquiry',
    body: 'Add the name, project, budget and source to one record. It takes about ten seconds, or bring your list over later.',
    note: 'Customer record created',
  },
  {
    no: '02',
    day: 'Day 0',
    title: 'Send the quotation',
    body: 'Log the figure, the scope and the valid-until date. The quote leaves your head and enters a pipeline you can trust.',
    note: 'Q-1048 · £42,500 · Valid to 24 Dec',
  },
  {
    no: '03',
    day: 'Day 2',
    title: 'Check in while it is fresh',
    body: 'A short note with one useful line: the install window, a finish sample, or a clear answer to their last question.',
    note: 'Template: kitchen quote follow-up',
  },
  {
    no: '04',
    day: 'Day 5',
    title: 'Give them a reason to reply',
    body: 'Send the drawing, the option or the timeline they asked for. “Just checking in” is not a follow-up. It is a shrug.',
    note: 'Reminder due · message already drafted',
  },
  {
    no: '05',
    day: 'Day 12',
    title: 'Ask for a clear answer',
    body: 'Ask for a yes or a no before the quote expires. Either answer is useful. A closed no frees the slot for the next job.',
    note: 'Status: accepted or declined',
  },
]

const ROUTE = 'M 92 448 C 142 440, 150 394, 196 382 S 258 344, 312 322 S 398 286, 448 246 S 512 186, 544 142'

export function BlueprintSection() {
  const trackRef = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion() ?? false
  const [active, setActive] = useState(0)
  const { scrollYProgress } = useScroll({ target: trackRef, offset: ['start start', 'end end'] })
  const routeLength = useTransform(scrollYProgress, [0.04, 0.94], [0.08, 1])

  useMotionValueEvent(scrollYProgress, 'change', (value) => {
    if (value >= 0.995) {
      setActive(STEPS.length - 1)
    } else {
      setActive(Math.max(0, Math.min(STEPS.length - 1, Math.floor(value * STEPS.length))))
    }
  })

  return (
    <section className="blueprint-section" id="features" aria-labelledby="blueprint-title">
      <div className="container blueprint-intro">
        <div>
          <Reveal>
            <p className="section-kicker section-kicker-blue">
              <span>03</span>
              The follow-up blueprint
            </p>
          </Reveal>
          <Reveal delay={0.05}>
            <h2 className="display-lg" id="blueprint-title">
              Five moves from first visit to a signed quote.
            </h2>
          </Reveal>
        </div>
        <Reveal delay={0.1}>
          <p className="blueprint-intro-copy">
            This is the cadence built into every quotation. You can change the dates, the wording and the channel. What you cannot do is forget the next step.
          </p>
        </Reveal>
      </div>

      <div className="blueprint-track" ref={trackRef}>
        <div className="blueprint-sticky">
          <div className="container blueprint-layout">
            <div className="blueprint-steps">
              {STEPS.map((step, index) => (
                <motion.article
                  key={step.no}
                  className={`blueprint-step ${active === index ? 'is-active' : ''} ${active > index ? 'is-passed' : ''}`}
                  animate={reduced ? undefined : { opacity: active === index ? 1 : 0.38, x: active === index ? 0 : -6 }}
                  transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                >
                  <div className="bp-step-rail" aria-hidden="true">
                    <span className="bp-step-no">{step.no}</span>
                    <i />
                  </div>
                  <div className="bp-step-content">
                    <span className="bp-step-day">{step.day}</span>
                    <h3>{step.title}</h3>
                    <p>{step.body}</p>
                    <span className="bp-step-note">{step.note}</span>
                  </div>
                </motion.article>
              ))}
            </div>

            <div className="blueprint-board-wrap">
              <div className="blueprint-board">
                <header className="bp-board-head">
                  <div>
                    <span>DWG R-01</span>
                    <strong>Follow-up sequence</strong>
                  </div>
                  <div className="bp-board-meta">
                    <span>Rev C</span>
                    <span>1:50</span>
                  </div>
                </header>

                <svg className="blueprint-svg" viewBox="0 0 620 520" role="img" aria-label="Blueprint drawing of a kitchen with a follow-up route marked across five touchpoints">
                  <defs>
                    <pattern id="bp-grid" width="20" height="20" patternUnits="userSpaceOnUse">
                      <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(130,175,255,0.09)" strokeWidth="1" />
                    </pattern>
                    <pattern id="bp-grid-major" width="100" height="100" patternUnits="userSpaceOnUse">
                      <path d="M 100 0 L 0 0 0 100" fill="none" stroke="rgba(130,175,255,0.16)" strokeWidth="1" />
                    </pattern>
                    <linearGradient id="bp-route-fade" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#3C7CFF" stopOpacity="0.25" />
                      <stop offset="100%" stopColor="#9CC2FF" />
                    </linearGradient>
                  </defs>

                  <rect x="16" y="16" width="588" height="488" rx="4" fill="url(#bp-grid)" stroke="rgba(160,198,255,0.34)" strokeWidth="1.5" />
                  <rect x="16" y="16" width="588" height="488" rx="4" fill="url(#bp-grid-major)" />

                  <g className="bp-sheet-text">
                    <text x="38" y="48">FOLLOW-UP SEQUENCE</text>
                    <text x="38" y="64" className="bp-sheet-dim">WHITFIELD · REAR EXTENSION · Q-1048</text>
                    <text x="582" y="48" textAnchor="end">SHEET 01 / 01</text>
                    <text x="582" y="64" textAnchor="end" className="bp-sheet-dim">SCALE 1:50</text>
                  </g>
                  <line x1="16" y1="80" x2="604" y2="80" stroke="rgba(160,198,255,0.26)" strokeWidth="1" />

                  {/* Floor plan, drawn as technical linework */}
                  <g fill="none" stroke="#9FC8FF" strokeLinecap="square" strokeLinejoin="miter">
                    <g strokeWidth="6" opacity="0.86">
                      <path d="M 92 140 H 408 V 374 H 92 Z" />
                      <path d="M 470 236 H 570 V 420 H 470 Z" />
                    </g>
                    <g strokeWidth="3.5" opacity="0.56">
                      <path d="M 92 266 H 244" />
                      <path d="M 244 140 V 218" />
                      <path d="M 408 314 H 470" />
                      <path d="M 328 140 V 188" />
                    </g>
                    <g strokeWidth="2" opacity="0.5">
                      <rect x="132" y="306" width="136" height="38" rx="2" />
                      <path d="M 320 160 H 392 M 320 172 H 380" />
                      <path d="M 118 176 H 214 V 206 H 118 Z" />
                      <circle cx="148" cy="191" r="9" />
                    </g>
                    <g strokeWidth="2" opacity="0.34">
                      <path d="M 92 110 V 140 M 92 110 H 120 M 408 110 V 140 M 408 110 H 380" />
                      <path d="M 440 140 V 470 H 600 V 140 Z" strokeDasharray="10 6" />
                      <path d="M 440 444 H 570 M 440 458 H 520" />
                    </g>
                  </g>

                  {/* Labels */}
                  <g className="bp-plan-label">
                    <text x="264" y="240">KITCHEN</text>
                    <text x="264" y="256" className="bp-sheet-dim">5.6 x 4.2 m</text>
                    <text x="486" y="226">EXTENSION</text>
                    <text x="168" y="329" className="bp-sheet-dim">ISLAND</text>
                    <text x="446" y="464" className="bp-sheet-dim">GARDEN / SOUTH-WEST</text>
                  </g>

                  {/* Dimension lines */}
                  <g stroke="#7FB2FF" strokeWidth="1.3" opacity="0.7">
                    <path d="M 92 396 H 408 M 92 390 V 402 M 408 390 V 402" />
                    <path d="M 426 140 V 374 M 420 140 H 432 M 420 374 H 432" />
                    <path d="M 470 438 H 570 M 470 432 V 444 M 570 432 V 444" />
                  </g>
                  <g className="bp-sheet-text bp-dim-text">
                    <text x="250" y="412">4.80 m</text>
                    <text x="442" y="262" transform="rotate(90 442 262)">4.20 m</text>
                    <text x="520" y="454">1.80 m</text>
                  </g>

                  {/* Follow-up route */}
                  <motion.path
                    d={ROUTE}
                    fill="none"
                    stroke="url(#bp-route-fade)"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                    style={{ pathLength: reduced ? 1 : routeLength }}
                  />

                  {[
                    { x: 92, y: 448, label: 'Enquiry', labelX: 104, labelY: 474, anchor: 'start' as const },
                    { x: 196, y: 382, label: 'Quote', labelX: 196, labelY: 366, anchor: 'middle' as const },
                    { x: 312, y: 322, label: 'Day 2', labelX: 312, labelY: 306, anchor: 'middle' as const },
                    { x: 448, y: 246, label: 'Day 5', labelX: 448, labelY: 230, anchor: 'middle' as const },
                    { x: 544, y: 142, label: 'Day 12', labelX: 558, labelY: 128, anchor: 'end' as const },
                  ].map((point, index) => {
                    const reached = index <= active
                    return (
                      <g key={point.label} className={reached ? 'bp-point is-on' : 'bp-point'}>
                        {index === active && (
                          <motion.circle
                            cx={point.x}
                            cy={point.y}
                            r="16"
                            fill="none"
                            stroke="#4D8BFF"
                            strokeWidth="1.5"
                            initial={{ opacity: 0.7, scale: 0.7 }}
                            animate={{ opacity: [0.7, 0.1], scale: [0.7, 1.45] }}
                            transition={{ duration: 1.8, repeat: Infinity, ease: 'easeOut' }}
                            style={{ transformOrigin: `${point.x}px ${point.y}px` }}
                          />
                        )}
                        <circle cx={point.x} cy={point.y} r={reached ? 8 : 6} fill={reached ? '#0C1930' : '#0A1426'} stroke={reached ? '#CFE4FF' : '#54739F'} strokeWidth="2.2" />
                        {reached && <circle cx={point.x} cy={point.y} r="3.2" fill="#6FA2FF" />}
                        <text x={point.labelX} y={point.labelY} textAnchor={point.anchor} className="bp-point-label">
                          {String(index + 1).padStart(2, '0')} · {point.label}
                        </text>
                      </g>
                    )
                  })}

                  {/* Compass and revision stamp */}
                  <g transform="translate(552 420)" fill="none" stroke="#7FB2FF" strokeWidth="1.4" opacity="0.8">
                    <circle r="22" />
                    <path d="M 0 14 V -16 M -8 -4 L 0 -16 L 8 -4" />
                  </g>
                  <text x="552" y="392" textAnchor="middle" className="bp-sheet-text">
                    N
                  </text>
                  <g transform="translate(504 350) rotate(-8)" opacity="0.9">
                    <rect x="-54" y="-17" width="108" height="34" fill="none" stroke="#7FB2FF" strokeWidth="1.5" />
                    <text x="0" y="4" textAnchor="middle" className="bp-sheet-text bp-stamp-text">
                      RECOVERABLE
                    </text>
                  </g>
                </svg>

                <footer className="bp-board-foot">
                  <div className="bp-board-progress" aria-hidden="true">
                    {STEPS.map((step, index) => (
                      <span key={step.no} className={index <= active ? 'is-on' : ''} />
                    ))}
                  </div>
                  <span className="bp-board-count">
                    Step {String(active + 1).padStart(2, '0')} / {String(STEPS.length).padStart(2, '0')}
                  </span>
                </footer>
              </div>
              <p className="bp-board-caption">Scroll to advance the sequence. Each touchpoint is attached to the quote, not to your memory.</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
