import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Link } from 'react-router'
import {
  ArrowUpRight,
  Box,
  Check,
  Clock,
  Copy,
  Home,
  Layers,
  Palette,
  RotateCcw,
  Ruler,
  Sparkles,
} from 'lucide-react'

import { Logo } from '../components/Logo'
import { usePrefersReducedMotion, useToast } from '../components/ui'
import { cad } from '../lib/format'
import {
  ADDITIONS,
  DEFAULT_DESIGN,
  DOOR_COLORS,
  LANDSCAPES,
  ROOF_COLORS,
  ROOF_STYLES,
  SIDINGS,
  WINDOW_STYLES,
  buildBudget,
  cyclePart,
  findDoorColor,
  findRoofColor,
  findSiding,
  formatDesignSummary,
  landscapeOption,
  loadDesign,
  partChangeMessage,
  roofStyleOption,
  saveDesign,
  windowStyleOption,
  type DesignPart,
  type DesignState,
  type SwatchOption,
} from './design'

const HomeDesignerScene = lazy(() => import('../../three/HomeDesignerScene'))

type ViewName = 'hero' | 'front' | 'rear' | 'top' | 'custom'

const VIEWS: { id: Exclude<ViewName, 'custom'>; label: string }[] = [
  { id: 'hero', label: '3/4 view' },
  { id: 'front', label: 'Front' },
  { id: 'rear', label: 'Rear' },
  { id: 'top', label: 'Plan' },
]

function Segmented<T extends string | number>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: T
  options: { value: T; label: string; hint?: string }[]
  onChange: (value: T) => void
}) {
  return (
    <div className="dz-seg" role="group" aria-label={label}>
      {options.map((option) => {
        const active = option.value === value
        return (
          <button
            key={String(option.value)}
            type="button"
            className={`dz-seg-btn ${active ? 'is-on' : ''}`}
            aria-pressed={active}
            onClick={() => onChange(option.value)}
          >
            <span>{option.label}</span>
            {option.hint && <em>{option.hint}</em>}
          </button>
        )
      })}
    </div>
  )
}

function Swatches<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: T
  options: SwatchOption<T>[]
  onChange: (value: T) => void
}) {
  return (
    <div className="dz-swatches" role="group" aria-label={label}>
      {options.map((option) => {
        const active = option.id === value
        return (
          <button
            key={option.id}
            type="button"
            className={`dz-swatch ${active ? 'is-on' : ''}`}
            style={{ '--sw': option.hex } as CSSProperties}
            aria-pressed={active}
            aria-label={`${option.label}${option.price > 0 ? `, plus ${cad(option.price)}` : ''}`}
            title={option.label}
            onClick={() => onChange(option.id)}
          >
            <span aria-hidden="true" />
          </button>
        )
      })}
    </div>
  )
}

function Field({
  label,
  value,
  children,
}: {
  label: string
  value?: string
  children: ReactNode
}) {
  return (
    <div className="dz-field">
      <div className="dz-field-head">
        <span>{label}</span>
        {value && <strong>{value}</strong>}
      </div>
      {children}
    </div>
  )
}

export function Designer() {
  const [design, setDesign] = useState<DesignState>(() => loadDesign())
  const [view, setView] = useState<ViewName>('hero')
  const [viewNonce, setViewNonce] = useState(0)
  const [notice, setNotice] = useState<{ id: number; text: string } | null>(null)
  const [copied, setCopied] = useState(false)
  const [savedFlash, setSavedFlash] = useState(false)
  const firstSave = useRef(true)
  const reduced = usePrefersReducedMotion()
  const toast = useToast()

  const budget = useMemo(() => buildBudget(design), [design])

  useEffect(() => {
    saveDesign(design)
    if (firstSave.current) {
      firstSave.current = false
      return
    }
    setSavedFlash(true)
    const timer = window.setTimeout(() => setSavedFlash(false), 1600)
    return () => window.clearTimeout(timer)
  }, [design])

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(null), 2600)
    return () => window.clearTimeout(timer)
  }, [notice])

  useEffect(() => {
    if (!copied) return
    const timer = window.setTimeout(() => setCopied(false), 1800)
    return () => window.clearTimeout(timer)
  }, [copied])

  const handlePart = useCallback(
    (part: DesignPart) => {
      const next = cyclePart(design, part)
      setDesign(next)
      setNotice({ id: Date.now(), text: partChangeMessage(next, part) })
    },
    [design],
  )

  const handleOrbitStart = useCallback(() => {
    setView((current) => (current === 'custom' ? current : 'custom'))
  }, [])

  const pickView = (name: Exclude<ViewName, 'custom'>) => {
    setView(name)
    setViewNonce((value) => value + 1)
  }

  const update = <K extends keyof DesignState>(key: K, value: DesignState[K]) => {
    setDesign((previous) => ({ ...previous, [key]: value }))
  }

  const handleReset = () => {
    setDesign(DEFAULT_DESIGN)
    setView('hero')
    setViewNonce((value) => value + 1)
    setNotice({ id: Date.now(), text: 'Design reset to the starting home' })
  }

  const handleCopy = async () => {
    const text = formatDesignSummary(design)
    try {
      if (!navigator.clipboard) throw new Error('Clipboard is not available')
      await navigator.clipboard.writeText(text)
      setCopied(true)
      toast('Quote summary copied to the clipboard.')
    } catch {
      toast('Copy was blocked. Select the budget lines and copy them instead.')
    }
  }

  const siding = findSiding(design.siding)
  const roofColor = findRoofColor(design.roofColor)
  const doorColor = findDoorColor(design.doorColor)
  const roof = roofStyleOption(design.roof)
  const windows = windowStyleOption(design.windows)
  const landscape = landscapeOption(design.landscape)

  return (
    <div className="dz">
      <header className="dz-topbar">
        <Link to="/" className="dz-brand" aria-label="RecoverAI Renovations, back to the website">
          <Logo />
        </Link>
        <div className="dz-crumb" aria-hidden="true">
          <span>3D Home Designer</span>
          <i />
          <span>Oakline Renovations · Toronto</span>
        </div>
        <div className="dz-top-actions">
          <span className={`dz-save ${savedFlash ? 'is-flash' : ''}`} aria-live="polite">
            {savedFlash ? <Check size={13} /> : <span className="dz-save-dot" aria-hidden="true" />}
            {savedFlash ? 'Saved just now' : 'Saved in this browser'}
          </span>
          <Link to="/app" className="btn btn-outline btn-sm dz-top-link">
            Workspace
            <ArrowUpRight size={14} />
          </Link>
        </div>
      </header>

      <div className="dz-body">
        <section className="dz-stage" aria-label="Interactive 3D home model">
          <div className="dz-canvas-wrap">
            <Suspense
              fallback={
                <div className="dz-loader" role="status">
                  <span className="dz-loader-ring" aria-hidden="true" />
                  <strong>Building your home</strong>
                  <span>Loading the interactive 3D model...</span>
                </div>
              }
            >
              <HomeDesignerScene
                design={design}
                view={view}
                viewNonce={viewNonce}
                reduced={reduced}
                onPartClick={handlePart}
                onOrbitStart={handleOrbitStart}
              />
            </Suspense>
          </div>

          <div className="dz-stage-bar">
            <div className="dz-views" role="group" aria-label="Camera views">
              {VIEWS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={view === item.id ? 'is-on' : ''}
                  aria-pressed={view === item.id}
                  onClick={() => pickView(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <button type="button" className="dz-reset-view" onClick={() => pickView('hero')}>
              <RotateCcw size={13} />
              Reset view
            </button>
          </div>

          <div className="dz-stage-tag" aria-hidden="true">
            <Box size={14} />
            Live 3D · {budget.area.toLocaleString('en-CA')} sq ft
          </div>

          {notice && (
            <div key={notice.id} className="dz-notice" role="status">
              <Check size={13} />
              {notice.text}
            </div>
          )}

          <div className="dz-stage-foot" aria-hidden="true">
            <span>
              <span className="dz-foot-dot" />
              Drag to orbit · Scroll to zoom
            </span>
            <span>Click any part of the home to change it</span>
          </div>
        </section>

        <aside className="dz-panel" aria-label="Home design controls">
          <div className="dz-panel-head">
            <p className="dz-eyebrow">
              <Sparkles size={13} />
              Design studio
            </p>
            <h1>
              Shape the home.
              <br />
              <span>Price it in seconds.</span>
            </h1>
            <p>Change the roof, colours, additions and garden. Click the model to change a part directly.</p>
          </div>

          <div className="dz-mobile-total">
            <div>
              <span>Estimated budget</span>
              <strong>{cad(budget.total)}</strong>
            </div>
            <div className="dz-mobile-meta">
              {budget.area.toLocaleString('en-CA')} sq ft · About {budget.weeks} weeks
            </div>
          </div>

          <div className="dz-scroll">
            <section className="dz-section" aria-labelledby="dz-form-title">
              <header className="dz-section-head">
                <h2 id="dz-form-title">
                  <Home size={15} />
                  Home form
                </h2>
                <span>Shape and roof</span>
              </header>

              <Field label="Storeys" value={design.storeys === 2 ? 'Two storeys' : 'One storey'}>
                <Segmented
                  label="Number of storeys"
                  value={design.storeys}
                  options={[
                    { value: 1, label: 'One storey' },
                    { value: 2, label: 'Two storeys', hint: `+${cad(145000)}` },
                  ]}
                  onChange={(value) => update('storeys', value)}
                />
              </Field>

              <Field label="Roof style" value={roof.label}>
                <Segmented
                  label="Roof style"
                  value={design.roof}
                  options={ROOF_STYLES.map((item) => ({
                    value: item.id,
                    label: item.label,
                    hint: item.price > 0 ? `+${cad(item.price)}` : undefined,
                  }))}
                  onChange={(value) => update('roof', value)}
                />
              </Field>

              <Field label="Windows" value={`${windows.label}${windows.price > 0 ? ` · +${cad(windows.price)}` : ''}`}>
                <Segmented
                  label="Window style"
                  value={design.windows}
                  options={WINDOW_STYLES.map((item) => ({
                    value: item.id,
                    label: item.label,
                    hint: item.price > 0 ? `+${cad(item.price)}` : undefined,
                  }))}
                  onChange={(value) => update('windows', value)}
                />
              </Field>
            </section>

            <section className="dz-section" aria-labelledby="dz-colour-title">
              <header className="dz-section-head">
                <h2 id="dz-colour-title">
                  <Palette size={15} />
                  Colours and finishes
                </h2>
                <span>Click a swatch</span>
              </header>

              <Field label="Siding colour" value={`${siding.label}${siding.price > 0 ? ` · +${cad(siding.price)}` : ''}`}>
                <Swatches label="Siding colour" value={design.siding} options={SIDINGS} onChange={(value) => update('siding', value)} />
              </Field>

              <Field label="Roof colour" value={roofColor.label}>
                <Swatches label="Roof colour" value={design.roofColor} options={ROOF_COLORS} onChange={(value) => update('roofColor', value)} />
              </Field>

              <Field label="Front door" value={doorColor.label}>
                <Swatches label="Front door colour" value={design.doorColor} options={DOOR_COLORS} onChange={(value) => update('doorColor', value)} />
              </Field>
            </section>

            <section className="dz-section" aria-labelledby="dz-add-title">
              <header className="dz-section-head">
                <h2 id="dz-add-title">
                  <Layers size={15} />
                  Additions
                </h2>
                <span>Turn parts on or off</span>
              </header>

              <div className="dz-additions">
                {ADDITIONS.map((option) => {
                  const on = design[option.key]
                  return (
                    <button
                      key={option.key}
                      type="button"
                      role="switch"
                      aria-checked={on}
                      className={`dz-add ${on ? 'is-on' : ''}`}
                      onClick={() => update(option.key, !on)}
                    >
                      <span className="dz-add-copy">
                        <strong>{option.label}</strong>
                        <span>{option.description}</span>
                      </span>
                      <span className="dz-add-meta">
                        <em>+{cad(option.price)}</em>
                        <span className="dz-switch" aria-hidden="true">
                          <i />
                        </span>
                      </span>
                    </button>
                  )
                })}
              </div>
            </section>

            <section className="dz-section" aria-labelledby="dz-garden-title">
              <header className="dz-section-head">
                <h2 id="dz-garden-title">
                  <Home size={15} />
                  Garden and landscape
                </h2>
                <span>Front and rear yard</span>
              </header>

              <Field label="Landscaping" value={landscape.price > 0 ? `${landscape.label} · +${cad(landscape.price)}` : landscape.label}>
                <Segmented
                  label="Landscaping"
                  value={design.landscape}
                  options={LANDSCAPES.map((item) => ({
                    value: item.id,
                    label: item.label,
                    hint: item.price > 0 ? `+${cad(item.price)}` : undefined,
                  }))}
                  onChange={(value) => update('landscape', value)}
                />
              </Field>
            </section>

            <section className="dz-section" aria-labelledby="dz-budget-title">
              <header className="dz-section-head">
                <h2 id="dz-budget-title">
                  <Ruler size={15} />
                  Budget breakdown
                </h2>
                <span>CAD, before HST</span>
              </header>

              <ul className="dz-lines">
                {budget.lines.map((line) => (
                  <li key={line.label}>
                    <span>{line.label}</span>
                    <strong>{cad(line.value)}</strong>
                  </li>
                ))}
              </ul>
              <p className="dz-budget-note">
                Prices are in Canadian dollars. Taxes and site work are extra. This is an estimate only. Confirm the scope with an Oakline Renovations site visit.
              </p>
            </section>
          </div>

          <footer className="dz-budget-bar">
            <div className="dz-total">
              <span>Estimated budget</span>
              <strong>{cad(budget.total)}</strong>
            </div>
            <div className="dz-meta">
              <span>
                <Ruler size={13} />
                {budget.area.toLocaleString('en-CA')} sq ft
              </span>
              <span>
                <Clock size={13} />
                About {budget.weeks} weeks
              </span>
              <span>CAD · before HST</span>
            </div>
            <div className="dz-actions">
              <button type="button" className="btn btn-primary btn-sm" onClick={handleCopy}>
                {copied ? <Check size={14} /> : <Copy size={14} />}
                {copied ? 'Copied' : 'Copy quote summary'}
              </button>
              <button type="button" className="btn btn-outline btn-sm" onClick={handleReset}>
                <RotateCcw size={14} />
                Reset design
              </button>
            </div>
          </footer>
        </aside>
      </div>
    </div>
  )
}
