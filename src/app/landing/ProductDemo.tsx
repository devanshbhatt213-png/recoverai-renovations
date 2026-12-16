import { AnimatePresence, motion } from 'motion/react'
import {
  ArrowUpRight,
  CalendarClock,
  Check,
  Copy,
  FileText,
  LayoutDashboard,
  RotateCcw,
  Send,
  Users,
} from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import { Link } from 'react-router'

import { CountUp } from '../components/charts'
import { StageBadge, QuoteBadge, useToast } from '../components/ui'
import { addDaysISO, cad, firstName, formatShortDate, initials } from '../lib/format'
import { fillTemplate, findTemplate, type TemplateContext, type TemplateId } from '../lib/templates'
import type { ActivityKind, Customer, CustomerStage, FollowUp, Quote, QuoteStatus } from '../lib/types'
import { Reveal } from './motion'

type DemoView = 'overview' | 'enquiries' | 'followups'

interface DemoReminder extends Omit<FollowUp, 'dueDate'> {
  due: string
  templateId: TemplateId
  done: boolean
}

interface DemoActivity {
  id: string
  kind: ActivityKind
  text: string
  time: string
}

const DEMO_CUSTOMERS: Customer[] = [
  {
    id: 'd1',
    name: 'Emma Whitfield',
    email: 'emma.whitfield@example.com',
    phone: '(416) 555-0142',
    address: '18 Raleigh Avenue, Toronto, ON M6G 1A1',
    projectType: 'Kitchen',
    projectTitle: 'Kitchen & rear extension',
    budget: 42500,
    stage: 'Quote sent',
    source: 'Referral',
    notes:
      '1930s semi. Knock through to the dining room and add 3.5m of glazing at the back. Architect drawings are in. Wants to start before the end of February.',
    createdAt: '',
  },
  {
    id: 'd2',
    name: 'Priya Shah',
    email: 'priya.shah@example.com',
    phone: '(416) 555-0318',
    address: '7 Ashdale Avenue, Toronto, ON M4L 2Y7',
    projectType: 'Bathroom',
    projectTitle: 'Family bathroom & en-suite',
    budget: 14800,
    stage: 'Follow-up',
    source: 'Instagram',
    notes: 'Two rooms. Walk-in shower and underfloor heating. Asked about the tile allowance; quote still open for four more days.',
    createdAt: '',
  },
  {
    id: 'd3',
    name: 'Aisha & Omar Rahman',
    email: 'aisha.rahman@example.com',
    phone: '(416) 555-0955',
    address: '63 Coldstream Avenue, Toronto, ON M5N 1X7',
    projectType: 'Kitchen',
    projectTitle: 'Open-plan kitchen diner',
    budget: 47500,
    stage: 'Quote sent',
    source: 'Referral',
    notes: 'Knock-through to the back room, bespoke bench seating and a pantry run. Quote sent four days ago.',
    createdAt: '',
  },
  {
    id: 'd4',
    name: 'Hannah Cole',
    email: 'hannah.cole@example.com',
    phone: '(416) 555-0773',
    address: '29 Westbury Crescent, Toronto, ON M5P 1N5',
    projectType: 'Full renovation',
    projectTitle: 'Ground floor renovation',
    budget: 56900,
    stage: 'Follow-up',
    source: 'Referral',
    notes: 'Full strip-out, new kitchen, powder room and flooring. Waiting on her builder friend to review the steel beam calculation.',
    createdAt: '',
  },
  {
    id: 'd5',
    name: 'Grace Turner',
    email: 'grace.turner@example.com',
    phone: '(416) 555-0606',
    address: '6 Oakland Avenue, Toronto, ON M4V 1A1',
    projectType: 'Other',
    projectTitle: 'Mudroom & side door',
    budget: 27800,
    stage: 'Won',
    source: 'Google',
    notes: 'Accepted five days ago after one follow-up. Deposit received. Joinery is on order.',
    createdAt: '',
  },
  {
    id: 'd6',
    name: 'Tom Barker',
    email: 'tom.barker@example.com',
    phone: '(416) 555-0527',
    address: '42 Kelway Boulevard, Toronto, ON M9A 2G2',
    projectType: 'Loft',
    projectTitle: 'Loft conversion with dormer',
    budget: 31200,
    stage: 'Consultation',
    source: 'Google',
    notes: 'Site visit booked for Thursday at 10:00. Confirm parking and loft access, and ask for the structural engineer’s drawings.',
    createdAt: '',
  },
]

const DEMO_QUOTES: Quote[] = [
  {
    id: 'dq1',
    reference: 'Q-1048',
    customerId: 'd1',
    title: 'Kitchen & rear extension',
    scope: 'Strip-out, steel frame, 3.5m sliding door, kitchen supply and install, flooring, drywall repair and paint.',
    amount: 42500,
    status: 'Pending',
    sentDate: addDaysISO(-6),
    validUntil: addDaysISO(8),
    createdAt: addDaysISO(-6),
  },
  {
    id: 'dq2',
    reference: 'Q-1047',
    customerId: 'd3',
    title: 'Open-plan kitchen diner',
    scope: 'Structural opening, bespoke bench seating, painted shaker kitchen, pantry run and lighting design.',
    amount: 47500,
    status: 'Pending',
    sentDate: addDaysISO(-4),
    validUntil: addDaysISO(10),
    createdAt: addDaysISO(-4),
  },
  {
    id: 'dq3',
    reference: 'Q-1043',
    customerId: 'd2',
    title: 'Family bathroom & en-suite',
    scope: 'Two bathrooms. Strip-out, rough-in plumbing and electrical, waterproofing, tiling, fixtures and install.',
    amount: 14800,
    status: 'Followed up',
    sentDate: addDaysISO(-8),
    validUntil: addDaysISO(4),
    responseNote: 'Asked about the tile allowance. Follow-up sent yesterday.',
    createdAt: addDaysISO(-8),
  },
  {
    id: 'dq4',
    reference: 'Q-1032',
    customerId: 'd4',
    title: 'Ground floor renovation',
    scope: 'Full strip-out, steel beam over rear opening, new kitchen and powder room, engineered flooring throughout.',
    amount: 56900,
    status: 'Followed up',
    sentDate: addDaysISO(-11),
    validUntil: addDaysISO(2),
    responseNote: 'Second follow-up sent. Waiting on a decision about the steel beam.',
    createdAt: addDaysISO(-11),
  },
  {
    id: 'dq5',
    reference: 'Q-1040',
    customerId: 'd5',
    title: 'Mudroom & side door',
    scope: 'New side door, custom mudroom millwork, stone floor, radiator and lighting.',
    amount: 27800,
    status: 'Accepted',
    sentDate: addDaysISO(-14),
    validUntil: addDaysISO(-1),
    respondedAt: addDaysISO(-5),
    responseNote: 'Accepted after one follow-up. Deposit received.',
    createdAt: addDaysISO(-14),
  },
]

const INITIAL_STATUSES: Record<string, QuoteStatus> = Object.fromEntries(DEMO_QUOTES.map((quote) => [quote.id, quote.status]))

const INITIAL_REMINDERS: DemoReminder[] = [
  {
    id: 'r1',
    customerId: 'd1',
    quoteId: 'dq1',
    title: 'Check in on the kitchen quote',
    channel: 'Email',
    due: 'Today',
    note: 'Ask whether they have questions about the glazing specification.',
    templateId: 'kitchen',
    completed: false,
    done: false,
  },
  {
    id: 'r2',
    customerId: 'd2',
    quoteId: 'dq3',
    title: 'Call Priya about the tile allowance',
    channel: 'Phone',
    due: 'Today',
    note: 'Confirm the optional upgrade is $2,400 and can be added before tiling.',
    templateId: 'bathroom',
    completed: false,
    done: false,
  },
  {
    id: 'r3',
    customerId: 'd3',
    quoteId: 'dq2',
    title: 'Send the day-five value note',
    channel: 'Email',
    due: 'In 2 days',
    note: 'Share the joinery drawings and the 12-week timeline.',
    templateId: 'unanswered',
    completed: false,
    done: false,
  },
  {
    id: 'r4',
    customerId: 'd6',
    title: 'Confirm Thursday’s loft survey',
    channel: 'Phone',
    due: 'Overdue by 2 days',
    note: 'Confirm parking and loft access.',
    templateId: 'general',
    completed: false,
    done: false,
  },
]

const INITIAL_ACTIVITIES: DemoActivity[] = [
  { id: 'da1', kind: 'won', text: 'Q-1040 accepted by Grace Turner. $27,800 added to won work.', time: '5 days ago' },
  { id: 'da2', kind: 'followup', text: 'Follow-up sent to Priya Shah on Q-1043.', time: 'Yesterday' },
  { id: 'da3', kind: 'quote', text: 'Q-1047 sent to Aisha & Omar Rahman for $47,500.', time: '4 days ago' },
  { id: 'da4', kind: 'customer', text: 'Tom Barker booked a loft survey for Thursday.', time: '3 days ago' },
]

const NAV_ITEMS: { id: DemoView; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'enquiries', label: 'Enquiries', icon: Users },
  { id: 'followups', label: 'Follow-ups', icon: CalendarClock },
]

function isDueNow(due: string): boolean {
  return due === 'Today' || due.startsWith('Overdue')
}

export function ProductDemo() {
  const toast = useToast()
  const [view, setView] = useState<DemoView>('overview')
  const [statuses, setStatuses] = useState<Record<string, QuoteStatus>>(INITIAL_STATUSES)
  const [reminders, setReminders] = useState<DemoReminder[]>(INITIAL_REMINDERS)
  const [activities, setActivities] = useState<DemoActivity[]>(INITIAL_ACTIVITIES)
  const [selectedCustomerId, setSelectedCustomerId] = useState('d1')
  const [selectedReminderId, setSelectedReminderId] = useState('r1')
  const [copied, setCopied] = useState(false)
  const localId = useRef(0)

  const quotes = useMemo(() => DEMO_QUOTES.map((quote) => ({ ...quote, status: statuses[quote.id] ?? quote.status })), [statuses])

  const metrics = useMemo(() => {
    const pending = quotes.filter((quote) => quote.status === 'Pending')
    const followed = quotes.filter((quote) => quote.status === 'Followed up')
    const accepted = quotes.filter((quote) => quote.status === 'Accepted')
    const sum = (list: Quote[]) => list.reduce((total, quote) => total + quote.amount, 0)
    const due = reminders.filter((reminder) => !reminder.done && isDueNow(reminder.due))
    return {
      pending,
      followed,
      accepted,
      pendingValue: sum(pending),
      followedValue: sum(followed),
      acceptedValue: sum(accepted),
      openValue: sum([...pending, ...followed]),
      openCount: pending.length + followed.length,
      dueCount: due.length,
      averageAccepted: accepted.length ? Math.round(sum(accepted) / accepted.length) : 0,
    }
  }, [quotes, reminders])

  const customerById = (id: string) => DEMO_CUSTOMERS.find((customer) => customer.id === id) ?? DEMO_CUSTOMERS[0]

  const stageFor = (customer: Customer): CustomerStage => {
    const quote = quotes.find((item) => item.customerId === customer.id)
    if (!quote) return customer.stage
    if (quote.status === 'Accepted') return 'Won'
    if (quote.status === 'Followed up') return 'Follow-up'
    if (quote.status === 'Pending') return 'Quote sent'
    return customer.stage
  }

  const addActivity = (kind: ActivityKind, text: string) => {
    localId.current += 1
    setActivities((current) => [{ id: `dl-${localId.current}`, kind, text, time: 'Just now' }, ...current].slice(0, 6))
  }

  const sendFollowUp = (quoteId: string) => {
    const quote = quotes.find((item) => item.id === quoteId)
    if (!quote || quote.status !== 'Pending') return
    const customer = customerById(quote.customerId)
    setStatuses((current) => ({ ...current, [quoteId]: 'Followed up' }))
    if (quoteId === 'dq1') {
      setReminders((current) => current.map((reminder) => (reminder.id === 'r1' ? { ...reminder, done: true, completed: true } : reminder)))
    }
    addActivity('followup', `Follow-up sent to ${customer.name} on ${quote.reference}.`)
    toast(`${quote.reference} moved from Pending to Followed up.`)
  }

  const acceptQuote = (quoteId: string) => {
    const quote = quotes.find((item) => item.id === quoteId)
    if (!quote || quote.status !== 'Followed up') return
    const customer = customerById(quote.customerId)
    setStatuses((current) => ({ ...current, [quoteId]: 'Accepted' }))
    addActivity('won', `${quote.reference} accepted by ${customer.name}. ${cad(quote.amount)} added to won work.`)
    toast(`${quote.reference} accepted. ${cad(quote.amount)} added to recovered revenue.`)
  }

  const toggleReminder = (reminderId: string) => {
    const reminder = reminders.find((item) => item.id === reminderId)
    if (!reminder) return
    const nextDone = !reminder.done
    setReminders((current) => current.map((item) => (item.id === reminderId ? { ...item, done: nextDone, completed: nextDone } : item)))
    addActivity('followup', nextDone ? `Follow-up completed: ${reminder.title}.` : `Follow-up reopened: ${reminder.title}.`)
  }

  const resetDemo = () => {
    setStatuses(INITIAL_STATUSES)
    setReminders(INITIAL_REMINDERS)
    setActivities(INITIAL_ACTIVITIES)
    setSelectedCustomerId('d1')
    setSelectedReminderId('r1')
    toast('Demo reset to its starting point.')
  }

  const selectedCustomer = customerById(selectedCustomerId)
  const selectedQuote = quotes.find((quote) => quote.customerId === selectedCustomer.id)

  const selectedReminder = reminders.find((item) => item.id === selectedReminderId) ?? reminders[0]
  const draft = useMemo(() => {
    const customer = customerById(selectedReminder.customerId)
    const quote = quotes.find((item) => item.id === selectedReminder.quoteId)
    const template = findTemplate(selectedReminder.templateId)
    const context: TemplateContext = {
      firstName: firstName(customer.name),
      project: customer.projectTitle.toLowerCase(),
      reference: quote?.reference ?? 'your quotation',
      amount: quote ? cad(quote.amount) : 'the agreed scope',
      validUntil: quote?.validUntil ? formatShortDate(quote.validUntil) : 'the date on your quote',
      sender: 'Daniel',
      company: 'Oakline Renovations',
    }
    return {
      name: template.name,
      channel: selectedReminder.channel,
      subject: fillTemplate(template.subject, context),
      body: fillTemplate(template.body, context),
    }
    // customerById is a pure lookup over module data.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedReminder, quotes])

  const copyDraft = async () => {
    try {
      await navigator.clipboard.writeText(`${draft.subject}\n\n${draft.body}`)
      setCopied(true)
      toast('Draft copied to clipboard.')
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      toast('Clipboard access is blocked here. Select the text and copy it manually.')
    }
  }

  const openCustomer = (customerId: string) => {
    setSelectedCustomerId(customerId)
    setView('enquiries')
  }

  const viewMeta: Record<DemoView, { title: string; sub: string }> = {
    overview: { title: 'Good morning, Daniel', sub: 'Oakline Renovations · Toronto' },
    enquiries: { title: 'Customer records', sub: 'Project details, quote status and the next step.' },
    followups: { title: 'Follow-ups', sub: 'The reminders that keep quiet quotes moving.' },
  }

  const pipelineRows: { status: QuoteStatus; label: string; list: Quote[]; total: number; className: string }[] = [
    { status: 'Pending', label: 'Pending', list: metrics.pending, total: metrics.pendingValue, className: 'is-pending' },
    { status: 'Followed up', label: 'Followed up', list: metrics.followed, total: metrics.followedValue, className: 'is-followed' },
    { status: 'Accepted', label: 'Accepted', list: metrics.accepted, total: metrics.acceptedValue, className: 'is-accepted' },
  ]
  const pipelineTotal = Math.max(1, metrics.pendingValue + metrics.followedValue + metrics.acceptedValue)

  return (
    <section className="demo-section section" id="product" aria-labelledby="demo-title">
      <div className="container">
        <div className="demo-intro">
          <div>
            <Reveal>
              <p className="section-kicker">
                <span>02</span>
                Interactive product tour
              </p>
            </Reveal>
            <Reveal delay={0.05}>
              <h2 className="display-lg" id="demo-title">
                Your pipeline, without the mental tabs.
              </h2>
            </Reveal>
          </div>
          <Reveal delay={0.1}>
            <p className="demo-intro-copy">
              Open a customer, tick off a reminder, or send the follow-up on Q-1048. Every number in this demo is wired to the same data, so you can watch the pipeline move.
            </p>
          </Reveal>
        </div>

        <Reveal delay={0.08}>
          <div className="demo-shell">
            <div className="demo-topbar">
              <div className="demo-url">
                <span className="demo-url-dots" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </span>
                <span className="demo-url-text">app.recoverai.co/oakline</span>
              </div>
              <div className="demo-topbar-actions">
                <span className="demo-live">
                  <i />
                  Live demo
                </span>
                <button type="button" className="demo-reset" onClick={resetDemo}>
                  <RotateCcw size={13} />
                  Reset
                </button>
              </div>
            </div>

            <div className="demo-body">
              <aside className="demo-side">
                <div className="demo-workspace">
                  <span className="demo-workspace-mark">OR</span>
                  <div>
                    <strong>Oakline Renovations</strong>
                    <span>Toronto · 1 user</span>
                  </div>
                </div>
                <nav className="demo-nav" aria-label="Demo workspace views">
                  {NAV_ITEMS.map((item) => {
                    const Icon = item.icon
                    const badge =
                      item.id === 'followups' ? metrics.dueCount : item.id === 'enquiries' ? DEMO_CUSTOMERS.length : metrics.openCount
                    return (
                      <button
                        key={item.id}
                        type="button"
                        className={`demo-nav-item ${view === item.id ? 'is-active' : ''}`}
                        aria-current={view === item.id ? 'page' : undefined}
                        onClick={() => setView(item.id)}
                      >
                        <Icon size={16} strokeWidth={1.8} />
                        <span>{item.label}</span>
                        <em>{badge}</em>
                      </button>
                    )
                  })}
                </nav>
                <div className="demo-side-note">
                  <FileText size={15} />
                  <p>This is a temporary sandbox. Nothing here touches your own workspace.</p>
                </div>
                <Link to="/app" className="demo-side-link">
                  Open the full workspace
                  <ArrowUpRight size={14} />
                </Link>
              </aside>

              <div className="demo-main">
                <header className="demo-main-head">
                  <div>
                    <h3>{viewMeta[view].title}</h3>
                    <p>{viewMeta[view].sub}</p>
                  </div>
                  <span className="demo-date">Wed 16 Dec</span>
                </header>

                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={view}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                  >
                    {view === 'overview' && (
                      <div className="demo-view">
                        <div className="demo-metrics">
                          <div>
                            <span>Potential revenue</span>
                            <strong>
                              <CountUp value={metrics.openValue} format={cad} />
                            </strong>
                            <small>{metrics.openCount} live quotes</small>
                          </div>
                          <div>
                            <span>Recovered this month</span>
                            <strong>
                              <CountUp value={metrics.acceptedValue} format={cad} />
                            </strong>
                            <small>{metrics.accepted.length} accepted</small>
                          </div>
                          <div>
                            <span>Pending quotes</span>
                            <strong>
                              <CountUp value={metrics.pending.length} />
                            </strong>
                            <small>{cad(metrics.pendingValue)} waiting</small>
                          </div>
                          <div>
                            <span>Follow-ups due</span>
                            <strong>
                              <CountUp value={metrics.dueCount} />
                            </strong>
                            <small>{metrics.dueCount === 0 ? 'All clear for today' : 'Today and overdue'}</small>
                          </div>
                        </div>

                        <div className="demo-grid">
                          <div className="demo-stack">
                            <section className="demo-panel">
                              <header className="demo-panel-head">
                                <div>
                                  <h4>Pipeline by value</h4>
                                  <p>Every live quotation, grouped by where it stands.</p>
                                </div>
                                <span className="demo-panel-tag">Live</span>
                              </header>
                              <div className="demo-pipeline">
                                {pipelineRows.map((row) => (
                                  <div className="demo-pipe-row" key={row.status}>
                                    <div className="demo-pipe-meta">
                                      <span className="demo-pipe-label">
                                        <i className={`pipe-dot ${row.className}`} />
                                        {row.label}
                                      </span>
                                      <span>
                                        {cad(row.total)} <em>{row.list.length} {row.list.length === 1 ? 'quote' : 'quotes'}</em>
                                      </span>
                                    </div>
                                    <div className="demo-pipe-track">
                                      <motion.span
                                        className={`demo-pipe-fill ${row.className}`}
                                        initial={false}
                                        animate={{ width: `${row.total > 0 ? Math.max(4, (row.total / pipelineTotal) * 100) : 0}%` }}
                                        transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                                      />
                                    </div>
                                  </div>
                                ))}
                              </div>
                              <footer className="demo-panel-foot">
                                <span>Average accepted quote</span>
                                <strong>{cad(metrics.averageAccepted)}</strong>
                                <span>across {metrics.accepted.length} won {metrics.accepted.length === 1 ? 'job' : 'jobs'}</span>
                              </footer>
                            </section>

                            <section className="demo-panel">
                              <header className="demo-panel-head">
                                <div>
                                  <h4>Quotations</h4>
                                  <p>Select a customer to open their record.</p>
                                </div>
                              </header>
                              <div className="demo-quotes">
                                {quotes.map((quote) => {
                                  const customer = customerById(quote.customerId)
                                  return (
                                    <div className={`demo-quote-row ${quote.id === 'dq1' ? 'is-focus' : ''}`} key={quote.id}>
                                      <button type="button" className="demo-quote-customer" onClick={() => openCustomer(customer.id)}>
                                        <span className="demo-avatar-sm">{initials(customer.name)}</span>
                                        <span>
                                          <strong>{customer.name}</strong>
                                          <small>{quote.reference} · {quote.title}</small>
                                        </span>
                                      </button>
                                      <span className="demo-quote-amount">{cad(quote.amount)}</span>
                                      <QuoteBadge status={quote.status} />
                                      {quote.status === 'Pending' && (
                                        <button type="button" className="demo-row-btn" onClick={() => sendFollowUp(quote.id)}>
                                          Send follow-up
                                        </button>
                                      )}
                                      {quote.status === 'Followed up' && (
                                        <button type="button" className="demo-row-btn demo-row-btn-quiet" onClick={() => acceptQuote(quote.id)}>
                                          Mark accepted
                                        </button>
                                      )}
                                      {quote.status === 'Accepted' && <span className="demo-row-done">Closed</span>}
                                    </div>
                                  )
                                })}
                              </div>
                            </section>
                          </div>

                          <div className="demo-stack">
                            <section className="demo-panel">
                              <header className="demo-panel-head">
                                <div>
                                  <h4>Follow-ups due</h4>
                                  <p>{metrics.dueCount === 0 ? 'Nothing left for today.' : 'Tick one off. The count follows.'}</p>
                                </div>
                              </header>
                              <ul className="demo-follow-list">
                                {reminders.filter((reminder) => isDueNow(reminder.due)).length === 0 && (
                                  <li className="demo-inline-empty">Nothing due. The rest of the schedule is yours.</li>
                                )}
                                {reminders
                                  .filter((reminder) => isDueNow(reminder.due))
                                  .map((reminder) => {
                                    const customer = customerById(reminder.customerId)
                                    return (
                                      <li key={reminder.id} className={reminder.done ? 'is-done' : ''}>
                                        <button
                                          type="button"
                                          className="check-btn"
                                          aria-label={reminder.done ? `Reopen: ${reminder.title}` : `Complete: ${reminder.title}`}
                                          aria-pressed={reminder.done}
                                          onClick={() => toggleReminder(reminder.id)}
                                        >
                                          {reminder.done && <Check size={12} strokeWidth={2.6} />}
                                        </button>
                                        <div>
                                          <strong>{reminder.title}</strong>
                                          <span>
                                            {customer.name} · {reminder.channel} · {reminder.due}
                                          </span>
                                        </div>
                                      </li>
                                    )
                                  })}
                              </ul>
                            </section>

                            <section className="demo-panel demo-activity">
                              <header className="demo-panel-head">
                                <div>
                                  <h4>Customer activity</h4>
                                  <p>The latest changes across the pipeline.</p>
                                </div>
                              </header>
                              <ul className="demo-activity-list" aria-live="polite">
                                {activities.map((activity) => (
                                  <li key={activity.id}>
                                    <i className={`activity-dot kind-${activity.kind}`} />
                                    <div>
                                      <p>{activity.text}</p>
                                      <small>{activity.time}</small>
                                    </div>
                                  </li>
                                ))}
                              </ul>
                            </section>
                          </div>
                        </div>

                        <p className="demo-try">
                          <Send size={13} />
                          {statuses.dq1 === 'Pending'
                            ? 'Try it: send the follow-up on Q-1048. It moves to Followed up and the numbers above update.'
                            : statuses.dq1 === 'Followed up'
                              ? 'Q-1048 is now followed up. Mark it accepted to see it move into recovered revenue.'
                              : 'Q-1048 is accepted and counted in recovered revenue. Reset the demo to try another path.'}
                        </p>
                      </div>
                    )}

                    {view === 'enquiries' && (
                      <div className="demo-split">
                        <div className="demo-panel demo-customer-list">
                          <header className="demo-panel-head">
                            <div>
                              <h4>Customers</h4>
                              <p>{DEMO_CUSTOMERS.length} records in this sandbox.</p>
                            </div>
                          </header>
                          <div className="demo-customer-rows">
                            {DEMO_CUSTOMERS.map((customer) => {
                              const stage = stageFor(customer)
                              return (
                                <button
                                  key={customer.id}
                                  type="button"
                                  className={`demo-cust-row ${selectedCustomer.id === customer.id ? 'is-selected' : ''}`}
                                  onClick={() => setSelectedCustomerId(customer.id)}
                                >
                                  <span className="demo-avatar-sm">{initials(customer.name)}</span>
                                  <span className="demo-cust-main">
                                    <strong>{customer.name}</strong>
                                    <small>{customer.projectTitle}</small>
                                  </span>
                                  <StageBadge stage={stage} />
                                  <span className="demo-cust-budget">{cad(customer.budget)}</span>
                                </button>
                              )
                            })}
                          </div>
                        </div>

                        <div className="demo-panel demo-customer-detail" aria-live="polite">
                          <header className="demo-detail-head">
                            <span className="demo-avatar-lg">{initials(selectedCustomer.name)}</span>
                            <div>
                              <h4>{selectedCustomer.name}</h4>
                              <p>{selectedCustomer.projectTitle}</p>
                            </div>
                            <StageBadge stage={stageFor(selectedCustomer)} />
                          </header>

                          <dl className="demo-detail-grid">
                            <div>
                              <dt>Budget</dt>
                              <dd>{cad(selectedCustomer.budget)}</dd>
                            </div>
                            <div>
                              <dt>Project type</dt>
                              <dd>{selectedCustomer.projectType}</dd>
                            </div>
                            <div>
                              <dt>Source</dt>
                              <dd>{selectedCustomer.source}</dd>
                            </div>
                            <div>
                              <dt>Contact</dt>
                              <dd>{selectedCustomer.phone}</dd>
                            </div>
                          </dl>

                          <div className="demo-note">
                            <span>Project note</span>
                            <p>{selectedCustomer.notes}</p>
                          </div>

                          {selectedQuote ? (
                            <div className="demo-linked">
                              <div className="demo-linked-head">
                                <div>
                                  <span>Linked quotation</span>
                                  <strong>{selectedQuote.reference}</strong>
                                </div>
                                <QuoteBadge status={selectedQuote.status} />
                              </div>
                              <div className="demo-linked-row">
                                <span>Value</span>
                                <strong>{cad(selectedQuote.amount)}</strong>
                              </div>
                              <div className="demo-linked-row">
                                <span>Sent</span>
                                <strong>{formatShortDate(selectedQuote.sentDate)}</strong>
                              </div>
                              <div className="demo-linked-row">
                                <span>Valid until</span>
                                <strong>{formatShortDate(selectedQuote.validUntil)}</strong>
                              </div>
                              <p className="demo-linked-scope">{selectedQuote.scope}</p>
                              {selectedQuote.responseNote && (
                                <p className="demo-linked-response">
                                  <i />
                                  {selectedQuote.responseNote}
                                </p>
                              )}
                              <div className="demo-linked-actions">
                                {selectedQuote.status === 'Pending' && (
                                  <button type="button" className="btn btn-primary btn-sm" onClick={() => sendFollowUp(selectedQuote.id)}>
                                    <Send size={13} />
                                    Send follow-up
                                  </button>
                                )}
                                {selectedQuote.status === 'Followed up' && (
                                  <>
                                    <button type="button" className="btn btn-primary btn-sm" onClick={() => acceptQuote(selectedQuote.id)}>
                                      <Check size={14} />
                                      Mark accepted
                                    </button>
                                    <span className="demo-action-note">The customer said yes.</span>
                                  </>
                                )}
                                {selectedQuote.status === 'Accepted' && (
                                  <span className="demo-action-done">
                                    <Check size={14} />
                                    Won. The quote is closed and counted in recovered revenue.
                                  </span>
                                )}
                              </div>
                            </div>
                          ) : (
                            <div className="demo-linked demo-linked-empty">
                              <span>No quote yet</span>
                              <p>The survey is booked for Thursday at 10:00. Add the visit notes, then raise the quotation from this record.</p>
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {view === 'followups' && (
                      <div className="demo-split demo-split-followups">
                        <div className="demo-panel">
                          <header className="demo-panel-head">
                            <div>
                              <h4>Reminders</h4>
                              <p>{reminders.filter((reminder) => !reminder.done).length} open. Tick one off to update the pipeline.</p>
                            </div>
                          </header>
                          <ul className="demo-reminders">
                            {reminders.map((reminder) => {
                              const customer = customerById(reminder.customerId)
                              const isSelected = selectedReminder.id === reminder.id
                              return (
                                <li key={reminder.id} className={`${reminder.done ? 'is-done' : ''} ${isSelected ? 'is-selected' : ''}`}>
                                  <button
                                    type="button"
                                    className="check-btn"
                                    aria-label={reminder.done ? `Reopen: ${reminder.title}` : `Complete: ${reminder.title}`}
                                    aria-pressed={reminder.done}
                                    onClick={() => toggleReminder(reminder.id)}
                                  >
                                    {reminder.done && <Check size={12} strokeWidth={2.6} />}
                                  </button>
                                  <button type="button" className="demo-reminder-main" onClick={() => setSelectedReminderId(reminder.id)}>
                                    <strong>{reminder.title}</strong>
                                    <span>
                                      {customer.name} · {reminder.channel}
                                    </span>
                                    <em className={isDueNow(reminder.due) ? 'is-due' : ''}>{reminder.due}</em>
                                  </button>
                                  <button
                                    type="button"
                                    className="demo-draft-btn"
                                    onClick={() => {
                                      setSelectedReminderId(reminder.id)
                                    }}
                                  >
                                    Preview
                                  </button>
                                </li>
                              )
                            })}
                          </ul>
                        </div>

                        <div className="demo-panel demo-draft" aria-live="polite">
                          <header className="demo-panel-head">
                            <div>
                              <span className="demo-draft-kicker">Local message template</span>
                              <h4>{draft.name}</h4>
                            </div>
                            <span className="demo-panel-tag">{draft.channel}</span>
                          </header>
                          <p className="demo-draft-subject">
                            <span>Subject</span>
                            {draft.subject}
                          </p>
                          <pre className="demo-draft-body">{draft.body}</pre>
                          <div className="demo-draft-foot">
                            <span>Generated in your browser. No AI API, no per-message cost.</span>
                            <button type="button" className="btn btn-primary btn-sm" onClick={copyDraft}>
                              {copied ? <Check size={14} /> : <Copy size={14} />}
                              {copied ? 'Copied' : 'Copy draft'}
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
