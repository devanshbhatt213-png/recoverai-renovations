import { ArrowRight, CalendarClock, Check, Plus, Send } from 'lucide-react'
import { useMemo } from 'react'
import { Link } from 'react-router'

import { CountUp, RevenueChart, Ring } from '../components/charts'
import { EmptyState, QuoteBadge } from '../components/ui'
import { dueLabel, formatShortDate, gbp, timeAgo, todayISO } from '../lib/format'
import { getMetrics, useStore } from '../lib/store'
import type { ActivityKind } from '../lib/types'

const PIPELINE_ROWS: { key: 'pending' | 'followed' | 'accepted' | 'declined'; label: string; className: string }[] = [
  { key: 'pending', label: 'Pending', className: 'is-pending' },
  { key: 'followed', label: 'Followed up', className: 'is-followed' },
  { key: 'accepted', label: 'Accepted', className: 'is-accepted' },
  { key: 'declined', label: 'Declined', className: 'is-declined' },
]

const ACTIVITY_LABEL: Record<ActivityKind, string> = {
  quote: 'Quote',
  customer: 'Customer',
  followup: 'Follow-up',
  won: 'Won',
  note: 'Note',
}

export function Overview() {
  const store = useStore()
  const { customers, quotes, followUps, activities, toggleFollowUp } = store
  const metrics = useMemo(() => getMetrics({ customers, quotes, followUps }), [customers, quotes, followUps])

  const customerName = (id: string) => customers.find((customer) => customer.id === id)?.name ?? 'Unknown customer'
  const today = todayISO()

  const openFollowUps = useMemo(
    () => followUps.filter((item) => !item.completed).sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
    [followUps],
  )
  const dueNow = openFollowUps.filter((item) => item.dueDate <= today)
  const nextUp = openFollowUps.find((item) => item.dueDate > today)
  const recentQuotes = useMemo(
    () => [...quotes].sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.reference.localeCompare(a.reference)).slice(0, 4),
    [quotes],
  )
  const sortedActivities = useMemo(
    () => [...activities].sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime()).slice(0, 8),
    [activities],
  )

  const pipelineTotals = {
    pending: metrics.pendingValue,
    followed: metrics.followedUpValue,
    accepted: metrics.acceptedValue,
    declined: metrics.declinedValue,
  }
  const pipelineCounts = {
    pending: metrics.pendingCount,
    followed: metrics.followedUpCount,
    accepted: metrics.acceptedCount,
    declined: metrics.declinedCount,
  }
  const pipelineMax = Math.max(1, ...Object.values(pipelineTotals))

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="page-eyebrow">Overview</p>
          <h1>Good morning, Daniel.</h1>
          <p className="page-sub">Here is where Oakline Renovations stands today.</p>
        </div>
        <div className="page-actions">
          <Link to="/app/follow-ups" state={{ create: true }} className="btn btn-outline btn-sm">
            <CalendarClock size={15} />
            Add reminder
          </Link>
          <Link to="/app/quotations" state={{ create: true }} className="btn btn-primary btn-sm">
            <Plus size={15} />
            New quotation
          </Link>
        </div>
      </header>

      <section className="metric-ledger" aria-label="Key numbers">
        <div className="metric-cell">
          <span className="metric-label">Total enquiries</span>
          <strong className="metric-value">
            <CountUp value={metrics.totalEnquiries} />
          </strong>
          <span className="metric-sub">All customer records</span>
        </div>
        <div className="metric-cell">
          <span className="metric-label">Quotes sent</span>
          <strong className="metric-value">
            <CountUp value={metrics.quotesSent} />
          </strong>
          <span className="metric-sub">
            {metrics.acceptedCount} accepted · {metrics.pendingCount} pending
          </span>
        </div>
        <div className="metric-cell">
          <span className="metric-label">Pending quotations</span>
          <strong className="metric-value">
            <CountUp value={metrics.pendingCount} />
          </strong>
          <span className="metric-sub">{gbp(metrics.pendingValue)} waiting</span>
        </div>
        <div className="metric-cell">
          <span className="metric-label">Follow-ups due</span>
          <strong className="metric-value">
            <CountUp value={metrics.dueFollowUpCount} />
          </strong>
          <span className="metric-sub">{metrics.dueFollowUpCount === 0 ? 'Nothing overdue' : 'Today and overdue'}</span>
        </div>
        <div className="metric-cell metric-cell-accent">
          <span className="metric-label">Potential revenue</span>
          <strong className="metric-value">
            <CountUp value={metrics.potentialValue} format={gbp} />
          </strong>
          <span className="metric-sub">
            In {metrics.pendingCount + metrics.followedUpCount} live {metrics.pendingCount + metrics.followedUpCount === 1 ? 'quote' : 'quotes'}
          </span>
        </div>
      </section>

      <div className="ov-grid">
        <section className="panel ov-chart-panel">
          <header className="panel-head">
            <div>
              <h2>Quoted vs accepted</h2>
              <p>The last six months of quotations and the revenue that came back.</p>
            </div>
            <span className="panel-hint">Hover a month</span>
          </header>
          {quotes.length > 0 ? (
            <RevenueChart quotes={quotes} />
          ) : (
            <EmptyState
              icon={<Send size={20} />}
              title="No quotations yet."
              body="Send your first quote and this chart will start showing what you have quoted against what came back."
              action={
                <Link to="/app/quotations" state={{ create: true }} className="btn btn-primary btn-sm">
                  Create a quotation
                </Link>
              }
            />
          )}
        </section>

        <section className="ov-rail">
          <div className="ov-section-head">
            <div>
              <h2>Follow-ups due</h2>
              <p>Today and anything overdue.</p>
            </div>
            <Link to="/app/follow-ups" className="panel-link">
              View all
            </Link>
          </div>

          {dueNow.length === 0 ? (
            <EmptyState
              compact
              icon={<CalendarClock size={19} />}
              title="Nothing due today."
              body="Quiet quotes do not close themselves. Add a reminder for the next one you want to nudge."
              action={
                <Link to="/app/follow-ups" state={{ create: true }} className="btn btn-outline btn-sm">
                  Add a reminder
                </Link>
              }
            />
          ) : (
            <ul className="due-list">
              {dueNow.slice(0, 4).map((item) => {
                const late = item.dueDate < today
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      className="check-btn"
                      aria-label={`Mark complete: ${item.title}`}
                      onClick={() => toggleFollowUp(item.id)}
                    >
                      <Check size={12} strokeWidth={2.6} />
                    </button>
                    <div className="due-main">
                      <strong>{item.title}</strong>
                      <span>
                        {customerName(item.customerId)} · {item.channel}
                      </span>
                    </div>
                    <span className={`due-when ${late ? 'is-late' : ''}`}>{dueLabel(item.dueDate)}</span>
                  </li>
                )
              })}
            </ul>
          )}

          {nextUp && (
            <p className="due-next">
              <span>Next up</span>
              {nextUp.title} · {dueLabel(nextUp.dueDate)}
            </p>
          )}
        </section>
      </div>

      <div className="ov-grid ov-grid-even">
        <section className="panel">
          <header className="panel-head">
            <div>
              <h2>Pipeline by value</h2>
              <p>Every quotation that has left the office.</p>
            </div>
          </header>
          <div className="ov-pipeline">
            {PIPELINE_ROWS.map((row) => {
              const total = pipelineTotals[row.key]
              const share = Math.max(0, (total / pipelineMax) * 100)
              return (
                <div className="ov-pipe-row" key={row.key}>
                  <div className="ov-pipe-meta">
                    <span>
                      <i className={`pipe-dot ${row.className}`} />
                      {row.label}
                    </span>
                    <span>
                      <strong>{gbp(total)}</strong>
                      <em>{pipelineCounts[row.key]} {pipelineCounts[row.key] === 1 ? 'quote' : 'quotes'}</em>
                    </span>
                  </div>
                  <div className="ov-pipe-track">
                    <span className={`ov-pipe-fill ${row.className}`} style={{ width: `${share === 0 ? 0 : Math.max(3, share)}%` }} />
                  </div>
                </div>
              )
            })}
          </div>
          <footer className="ov-win">
            <Ring value={metrics.winRate} label={`${metrics.winRate}%`} />
            <div>
              <span>Win rate on decided quotes</span>
              <strong>
                {metrics.acceptedCount} won from {metrics.acceptedCount + metrics.declinedCount} decided
              </strong>
              <p>Accepted and declined quotes only. Drafts and live quotes are left out.</p>
            </div>
          </footer>
        </section>

        <section className="panel">
          <header className="panel-head">
            <div>
              <h2>Recent quotations</h2>
              <p>The newest records in your pipeline.</p>
            </div>
            <Link to="/app/quotations" className="panel-link">
              All quotations
            </Link>
          </header>
          {recentQuotes.length === 0 ? (
            <EmptyState
              compact
              icon={<Send size={19} />}
              title="No quotations yet."
              body="Once you record a quote, it will appear here with its amount and status."
              action={
                <Link to="/app/quotations" state={{ create: true }} className="btn btn-primary btn-sm">
                  Create a quotation
                </Link>
              }
            />
          ) : (
            <ul className="ov-quote-list">
              {recentQuotes.map((quote) => (
                <li key={quote.id}>
                  <div className="ov-quote-main">
                    <strong>{quote.title}</strong>
                    <span>
                      {quote.reference} · {customerName(quote.customerId)}
                    </span>
                  </div>
                  <div className="ov-quote-side">
                    <strong>{gbp(quote.amount)}</strong>
                    <QuoteBadge status={quote.status} />
                  </div>
                </li>
              ))}
            </ul>
          )}
          <Link to="/app/quotations" className="ov-quote-foot">
            Open the quotation ledger
            <ArrowRight size={14} />
          </Link>
        </section>
      </div>

      <section className="panel ov-activity-panel">
        <header className="panel-head">
          <div>
            <h2>Customer activity</h2>
            <p>What changed, newest first.</p>
          </div>
        </header>
        {sortedActivities.length === 0 ? (
          <EmptyState compact title="No activity yet." body="Changes to customers, quotes and reminders will show up here." />
        ) : (
          <ul className="ov-activity-list">
            {sortedActivities.map((activity) => (
              <li key={activity.id}>
                <i className={`activity-dot kind-${activity.kind}`} aria-hidden="true" />
                <div>
                  <span className="ov-activity-kind">{ACTIVITY_LABEL[activity.kind]}</span>
                  <p>{activity.text}</p>
                </div>
                <time dateTime={activity.at}>{timeAgo(activity.at)}</time>
              </li>
            ))}
          </ul>
        )}
      </section>

      <p className="page-footnote">
        Sample data dated around today ({formatShortDate(today)}). Everything saves to this browser only.
      </p>
    </div>
  )
}
