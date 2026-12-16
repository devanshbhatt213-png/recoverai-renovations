import { motion, useReducedMotion } from 'motion/react'
import { ArrowDown, Move3d } from 'lucide-react'
import { Suspense, lazy, useRef, useState, type PointerEvent } from 'react'
import { Link } from 'react-router'

import { usePrefersReducedMotion } from '../components/ui'
import { HOTSPOTS } from './hotspots'
import { Magnetic, scrollToSection } from './motion'
import type { OrbitState } from '../../three/HeroScene'

const HeroScene = lazy(() => import('../../three/HeroScene'))

function SceneFallback() {
  return (
    <div className="scene-loader" role="status" aria-live="polite">
      <svg viewBox="0 0 420 300" className="scene-loader-art" aria-hidden="true">
        <path d="M60 128 210 36l150 92" />
        <path d="M92 118v128h236V118" />
        <path d="M122 246V150h82v96M204 196h94v50" />
        <path d="M265 246V166h44v80" />
        <path d="M20 270h380" className="loader-dim" />
        <path d="m300 80 70-24M322 102l52-18" className="loader-dim" />
      </svg>
      <div className="scene-loader-bar">
        <motion.span
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1], repeat: Infinity, repeatDelay: 0.2 }}
        />
      </div>
      <p>Drawing the model</p>
    </div>
  )
}

export function Hero() {
  const reduced = usePrefersReducedMotion()
  const heroReduced = useReducedMotion()
  const [activeStage, setActiveStage] = useState('quote')
  const [hasDragged, setHasDragged] = useState(false)
  const orbitRef = useRef<OrbitState>({ yaw: 0.5, pitch: 0.02, dragging: false, lastInteraction: 0 })
  const hotspotRefs = useRef<Record<string, HTMLButtonElement | null>>({})
  const drag = useRef({ x: 0, y: 0, moved: false })
  const active = HOTSPOTS.find((hotspot) => hotspot.id === activeStage) ?? HOTSPOTS[1]

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest('button, a')) return
    const orbit = orbitRef.current
    orbit.dragging = true
    drag.current = { x: event.clientX, y: event.clientY, moved: false }
    event.currentTarget.setPointerCapture?.(event.pointerId)
  }

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const orbit = orbitRef.current
    if (!orbit.dragging) return
    const dx = event.clientX - drag.current.x
    const dy = event.clientY - drag.current.y
    drag.current.x = event.clientX
    drag.current.y = event.clientY
    orbit.yaw += dx * 0.0075
    orbit.pitch = Math.max(-0.15, Math.min(0.1, orbit.pitch + dy * 0.0024))
    orbit.lastInteraction = performance.now() / 1000
    if (!drag.current.moved && Math.abs(dx) + Math.abs(dy) > 2) {
      drag.current.moved = true
      setHasDragged(true)
    }
  }

  const endDrag = (event: PointerEvent<HTMLDivElement>) => {
    const orbit = orbitRef.current
    if (!orbit.dragging) return
    orbit.dragging = false
    orbit.lastInteraction = performance.now() / 1000
    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
  }

  const line = { display: 'block', overflow: 'hidden' }

  return (
    <section className="hero" id="top" aria-labelledby="hero-title">
      <div className="hero-atmosphere" aria-hidden="true">
        <div className="hero-glow hero-glow-blue" />
        <div className="hero-glow hero-glow-violet" />
        <div className="hero-rails">
          <span />
          <span />
          <span />
          <span />
          <span />
        </div>
      </div>

      <div className="hero-inner">
        <div className="hero-copy">
          <motion.p
            className="hero-kicker"
            initial={heroReduced ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          >
            <span className="signal-dot" aria-hidden="true" />
            Quote recovery for Canadian renovation contractors
          </motion.p>

          <h1 className="hero-title" id="hero-title" aria-label="Every Quote Deserves a Second Chance.">
            {['Every Quote', 'Deserves a', 'Second Chance.'].map((text, index) => (
              <span key={text} style={line}>
                <motion.span
                  className="hero-line"
                  initial={heroReduced ? false : { y: '108%' }}
                  animate={{ y: '0%' }}
                  transition={{ duration: 0.95, delay: 0.08 + index * 0.09, ease: [0.16, 1, 0.3, 1] }}
                >
                  {text}
                </motion.span>
              </span>
            ))}
          </h1>

          <motion.p
            className="hero-sub"
            initial={heroReduced ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.46, ease: [0.22, 1, 0.36, 1] }}
          >
            The intelligent follow-up platform helping renovation contractors turn forgotten quotations into real projects.
          </motion.p>

          <motion.div
            className="hero-actions"
            initial={heroReduced ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.56, ease: [0.22, 1, 0.36, 1] }}
          >
            <Magnetic>
              <Link to="/app" className="btn btn-primary btn-lg">
                Start Free
              </Link>
            </Magnetic>
            <button type="button" className="btn btn-ghost btn-lg" onClick={() => scrollToSection('product')}>
              Explore Platform
              <ArrowDown size={16} strokeWidth={1.8} />
            </button>
          </motion.div>

          <motion.p
            className="hero-note"
            initial={heroReduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.7, delay: 0.72 }}
          >
            Free to try. No card. Your data stays in this browser.
          </motion.p>
        </div>

        <div className="hero-visual">
          <div
            className={`hero-stage ${reduced ? 'is-reduced' : ''}`}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            onLostPointerCapture={() => {
              orbitRef.current.dragging = false
            }}
          >
            <div className="hero-canvas">
              <Suspense fallback={<SceneFallback />}>
                <HeroScene
                  activeStage={activeStage}
                  hotspots={HOTSPOTS}
                  hotspotRefs={hotspotRefs}
                  orbitRef={orbitRef}
                  reduced={reduced}
                />
              </Suspense>
            </div>

            <div className="hotspot-layer">
              {HOTSPOTS.map((hotspot) => (
                <button
                  key={hotspot.id}
                  ref={(node) => {
                    hotspotRefs.current[hotspot.id] = node
                  }}
                  type="button"
                  className={`hotspot ${activeStage === hotspot.id ? 'is-active' : ''}`}
                  aria-pressed={activeStage === hotspot.id}
                  aria-label={`Step ${hotspot.step}: ${hotspot.title}`}
                  style={{ opacity: 0 }}
                  onClick={() => setActiveStage(hotspot.id)}
                >
                  <span className="hotspot-ring" aria-hidden="true" />
                  <span className="hotspot-dot" aria-hidden="true" />
                  <span className="hotspot-label">
                    <b>{hotspot.step}</b>
                    {hotspot.label}
                  </span>
                </button>
              ))}
            </div>

            <div className="float-quote" aria-hidden="true">
              <div className="float-quote-head">
                <span>Quotation</span>
                <span className="float-quote-ref">Q-1048</span>
              </div>
              <div className="float-quote-main">
                <strong>$42,500</strong>
                <span className="status-chip status-chip-blue">
                  <i />
                  Follow-up due
                </span>
              </div>
              <div className="float-quote-row">
                <span>Emma Whitfield</span>
                <span>Kitchen &amp; extension</span>
              </div>
              <div className="float-quote-progress">
                <span />
              </div>
            </div>

            <div className="stage-hint" aria-hidden="true">
              <span className="stage-hint-icon">
                <Move3d size={14} />
              </span>
              <span>
                {hasDragged ? 'Drag again to turn the model' : 'Drag to orbit'}
                <i />
                Tap a marker to follow a quote
              </span>
            </div>
          </div>

          <motion.aside
            className="stage-card"
            key={active.id}
            initial={heroReduced ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            aria-live="polite"
          >
            <div className="stage-card-top">
              <span className="stage-card-step">
                {active.step} <i>/ 04</i>
              </span>
              <span className="stage-card-chip">{active.chip}</span>
            </div>
            <h3>{active.title}</h3>
            <p>{active.body}</p>
            <div className="stage-card-foot">
              <span>{active.metric}</span>
              <div className="stage-pips" aria-hidden="true">
                {HOTSPOTS.map((hotspot) => (
                  <button
                    key={hotspot.id}
                    type="button"
                    tabIndex={-1}
                    className={hotspot.id === activeStage ? 'is-on' : ''}
                    onClick={() => setActiveStage(hotspot.id)}
                    aria-label={`Show ${hotspot.label}`}
                  />
                ))}
              </div>
            </div>
          </motion.aside>
        </div>
      </div>

      <motion.button
        type="button"
        className="hero-scroll"
        onClick={() => scrollToSection('why')}
        initial={heroReduced ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1, duration: 0.7 }}
      >
        <span>Scroll to see where quotes go quiet</span>
        <span className="hero-scroll-line" aria-hidden="true" />
      </motion.button>
    </section>
  )
}
