import { AnimatePresence, motion } from 'motion/react'
import {
  ArrowUpRight,
  Box,
  CalendarClock,
  ChevronRight,
  FileText,
  LayoutDashboard,
  Menu,
  MessageSquareText,
  RotateCcw,
  Users,
  X,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router'

import { Logo } from '../components/Logo'
import { useToast } from '../components/ui'
import { formatToday } from '../lib/format'
import { getMetrics, useStore } from '../lib/store'
import { Customers } from './Customers'
import { FollowUps } from './FollowUps'
import { Messages } from './Messages'
import { Overview } from './Overview'
import { Quotations } from './Quotations'

const NAV = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'quotations', label: 'Quotations', icon: FileText },
  { id: 'follow-ups', label: 'Follow-ups', icon: CalendarClock },
  { id: 'messages', label: 'Messages', icon: MessageSquareText },
] as const

type SectionId = (typeof NAV)[number]['id']

const PAGE_TITLES: Record<SectionId, string> = {
  overview: 'Overview',
  customers: 'Customers',
  quotations: 'Quotations',
  'follow-ups': 'Follow-ups',
  messages: 'Messages',
}

function isSection(value: string | undefined): value is SectionId {
  return NAV.some((item) => item.id === value)
}

export function Workspace() {
  const params = useParams<{ section?: string }>()
  const toast = useToast()
  const { customers, quotes, followUps, resetDemo } = useStore()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [confirmReset, setConfirmReset] = useState(false)

  const active: SectionId = isSection(params.section) ? params.section : 'overview'
  const metrics = useMemo(() => getMetrics({ customers, quotes, followUps }), [customers, quotes, followUps])

  useEffect(() => {
    setMobileOpen(false)
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [active])

  useEffect(() => {
    if (!mobileOpen) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = previous
      window.removeEventListener('keydown', onKey)
    }
  }, [mobileOpen])

  useEffect(() => {
    if (!confirmReset) return
    const timer = window.setTimeout(() => setConfirmReset(false), 3500)
    return () => window.clearTimeout(timer)
  }, [confirmReset])

  const handleReset = () => {
    if (!confirmReset) {
      setConfirmReset(true)
      return
    }
    resetDemo()
    setConfirmReset(false)
    toast('Demo data restored.')
  }

  const badgeFor = (id: SectionId): number | null => {
    if (id === 'customers') return customers.length
    if (id === 'quotations') return metrics.pendingCount + metrics.followedUpCount
    if (id === 'follow-ups') return metrics.dueFollowUpCount
    return null
  }

  return (
    <div className="ws">
      <aside className={`ws-side ${mobileOpen ? 'is-open' : ''}`} aria-label="Workspace navigation">
        <div className="ws-side-head">
          <Link to="/" className="ws-brand" aria-label="RecoverAI Renovations, back to the website">
            <Logo />
          </Link>
          <button type="button" className="ws-side-close" onClick={() => setMobileOpen(false)} aria-label="Close navigation">
            <X size={18} />
          </button>
        </div>

        <div className="ws-account">
          <span className="ws-account-mark">OR</span>
          <div>
            <strong>Oakline Renovations</strong>
            <span>Toronto · Demo workspace</span>
          </div>
        </div>

        <nav className="ws-nav" aria-label="Workspace sections">
          {NAV.map((item) => {
            const Icon = item.icon
            const badge = badgeFor(item.id)
            return (
              <Link
                key={item.id}
                to={`/app/${item.id}`}
                className={`ws-nav-link ${active === item.id ? 'is-active' : ''}`}
                aria-current={active === item.id ? 'page' : undefined}
              >
                <Icon size={17} strokeWidth={1.8} />
                <span>{item.label}</span>
                {badge !== null && badge > 0 && <em>{badge}</em>}
              </Link>
            )
          })}
          <Link to="/designer" className="ws-nav-link ws-nav-designer">
            <Box size={17} strokeWidth={1.8} />
            <span>3D Designer</span>
            <em>New</em>
          </Link>
        </nav>

        <div className="ws-side-foot">
          <div className="ws-local">
            <span className="ws-local-dot" aria-hidden="true" />
            <div>
              <strong>Local prototype</strong>
              <p>Changes save to this browser.</p>
            </div>
          </div>
          <button type="button" className={`ws-reset ${confirmReset ? 'is-confirm' : ''}`} onClick={handleReset}>
            <RotateCcw size={13} />
            {confirmReset ? 'Click again to reset' : 'Reset demo data'}
          </button>
        </div>
      </aside>

      <AnimatePresence>
        {mobileOpen && (
          <motion.button
            type="button"
            className="ws-scrim"
            aria-label="Close navigation"
            onClick={() => setMobileOpen(false)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          />
        )}
      </AnimatePresence>

      <div className="ws-main">
        <header className="ws-topbar">
          <div className="ws-topbar-left">
            <button type="button" className="ws-menu-btn" onClick={() => setMobileOpen(true)} aria-label="Open navigation">
              <Menu size={18} />
            </button>
            <div className="ws-crumb">
              <span>Workspace</span>
              <ChevronRight size={13} />
              <strong>{PAGE_TITLES[active]}</strong>
            </div>
          </div>
          <div className="ws-topbar-right">
            <span className="ws-topbar-date">{formatToday()}</span>
            <Link to="/" className="ws-exit">
              View site
              <ArrowUpRight size={14} />
            </Link>
          </div>
        </header>

        <main className="ws-content" id="main">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={active}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            >
              {active === 'overview' && <Overview />}
              {active === 'customers' && <Customers />}
              {active === 'quotations' && <Quotations />}
              {active === 'follow-ups' && <FollowUps />}
              {active === 'messages' && <Messages />}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

    </div>
  )
}
