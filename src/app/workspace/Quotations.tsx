import { ChevronRight, Pencil, Plus, Search, Send, Trash2 } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type Dispatch, type FormEvent, type SetStateAction } from 'react'
import { useLocation, useNavigate } from 'react-router'

import {
  Drawer,
  EmptyState,
  Field,
  QuoteBadge,
  SelectInput,
  TextArea,
  TextInput,
  useToast,
} from '../components/ui'
import { addDaysISO, cad, formatShortDate, todayISO } from '../lib/format'
import { useStore } from '../lib/store'
import { QUOTE_STATUSES, type Quote, type QuoteInput, type QuoteStatus } from '../lib/types'

type QuoteDrawerState = { mode: 'view' | 'edit' | 'new'; id?: string } | null

interface QuoteFormState {
  customerId: string
  title: string
  scope: string
  amount: string
  status: QuoteStatus
  sentDate: string
  validUntil: string
  responseNote: string
}

function blankForm(customers: { id: string; projectTitle: string }[]): QuoteFormState {
  return {
    customerId: customers[0]?.id ?? '',
    title: customers[0]?.projectTitle ?? '',
    scope: '',
    amount: '',
    status: 'Pending',
    sentDate: todayISO(),
    validUntil: addDaysISO(14),
    responseNote: '',
  }
}

function toForm(quote: Quote): QuoteFormState {
  return {
    customerId: quote.customerId,
    title: quote.title,
    scope: quote.scope,
    amount: String(quote.amount),
    status: quote.status,
    sentDate: quote.sentDate,
    validUntil: quote.validUntil,
    responseNote: quote.responseNote ?? '',
  }
}

const FILTERS: ('All' | QuoteStatus)[] = ['All', ...QUOTE_STATUSES]

export function Quotations() {
  const store = useStore()
  const location = useLocation()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'All' | QuoteStatus>('All')
  const [drawer, setDrawer] = useState<QuoteDrawerState>(null)

  const customers = store.customers
  const quotes = store.quotes
  const customerName = (id: string) => customers.find((customer) => customer.id === id)?.name ?? 'Unknown customer'

  useEffect(() => {
    const routeState = location.state as { create?: boolean } | null
    if (routeState?.create) {
      setDrawer({ mode: 'new' })
      navigate(location.pathname, { replace: true, state: null })
    }
  }, [location.state, location.pathname, navigate])

  const counts = useMemo(() => {
    const map: Record<string, number> = { All: quotes.length }
    for (const status of QUOTE_STATUSES) map[status] = quotes.filter((quote) => quote.status === status).length
    return map
  }, [quotes])

  const ledger = useMemo(() => {
    const rows: { status: QuoteStatus; className: string }[] = [
      { status: 'Pending', className: 'is-pending' },
      { status: 'Followed up', className: 'is-followed' },
      { status: 'Accepted', className: 'is-accepted' },
      { status: 'Declined', className: 'is-declined' },
    ]
    return rows.map((row) => {
      const list = quotes.filter((quote) => quote.status === row.status)
      return { ...row, count: list.length, total: list.reduce((sum, quote) => sum + quote.amount, 0) }
    })
  }, [quotes])

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return [...quotes]
      .filter((quote) => statusFilter === 'All' || quote.status === statusFilter)
      .filter((quote) => {
        if (!needle) return true
        const name = customers.find((customer) => customer.id === quote.customerId)?.name ?? ''
        return [quote.reference, quote.title, quote.scope, quote.responseNote ?? '', name].join(' ').toLowerCase().includes(needle)
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.reference.localeCompare(a.reference))
  }, [quotes, statusFilter, query, customers])

  const clearFilters = () => {
    setQuery('')
    setStatusFilter('All')
  }

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="page-eyebrow">Quotations</p>
          <h1>Every quote, with a next step.</h1>
          <p className="page-sub">Record the value, watch the status and log what the customer says.</p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setDrawer({ mode: 'new' })}>
            <Plus size={15} />
            New quotation
          </button>
        </div>
      </header>

      <section className="quote-ledger" aria-label="Quotation totals by status">
        {ledger.map((row) => (
          <div key={row.status}>
            <span className="quote-ledger-label">
              <i className={`pipe-dot ${row.className}`} />
              {row.status}
            </span>
            <strong>{cad(row.total)}</strong>
            <small>
              {row.count} {row.count === 1 ? 'quote' : 'quotes'}
            </small>
          </div>
        ))}
      </section>

      <div className="toolbar toolbar-quotes">
        <div className="toolbar-search">
          <Search size={16} aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search reference, customer, title or scope"
            aria-label="Search quotations"
          />
        </div>
        <div className="filter-chips" role="group" aria-label="Filter by quotation status">
          {FILTERS.map((filter) => (
            <button
              key={filter}
              type="button"
              className={statusFilter === filter ? 'is-active' : ''}
              aria-pressed={statusFilter === filter}
              onClick={() => setStatusFilter(filter)}
            >
              {filter}
              <em>{counts[filter] ?? 0}</em>
            </button>
          ))}
        </div>
      </div>

      {quotes.length === 0 ? (
        <div className="panel">
          <EmptyState
            icon={<Send size={22} />}
            title="No quotations yet."
            body="Record the first quote you send. Add the value and valid-until date, and RecoverAI will keep the follow-up in view."
            action={
              <button type="button" className="btn btn-primary" onClick={() => setDrawer({ mode: 'new' })}>
                <Plus size={15} />
                Create a quotation
              </button>
            }
          />
        </div>
      ) : filtered.length === 0 ? (
        <div className="panel">
          <EmptyState
            icon={<Search size={22} />}
            title="No quotations match."
            body="Try another search, or clear the filters to see every quote again."
            action={
              <button type="button" className="btn btn-outline" onClick={clearFilters}>
                Clear filters
              </button>
            }
          />
        </div>
      ) : (
        <div className="table-panel">
          <div className="quote-row quote-row-head" aria-hidden="true">
            <span>Quotation</span>
            <span>Customer</span>
            <span>Value</span>
            <span>Status</span>
            <span>Dates</span>
            <span />
          </div>
          <ul className="quote-rows">
            {filtered.map((quote) => (
              <li key={quote.id}>
                <button
                  type="button"
                  className="quote-row"
                  onClick={() => setDrawer({ mode: 'view', id: quote.id })}
                  aria-label={`Open quotation ${quote.reference} for ${customerName(quote.customerId)}`}
                >
                  <span className="quote-cell quote-cell-main">
                    <strong>{quote.reference}</strong>
                    <small>{quote.title}</small>
                  </span>
                  <span className="quote-cell quote-cell-customer">{customerName(quote.customerId)}</span>
                  <span className="quote-cell quote-cell-amount">{cad(quote.amount)}</span>
                  <span className="quote-cell quote-cell-status">
                    <QuoteBadge status={quote.status} />
                  </span>
                  <span className="quote-cell quote-cell-dates">
                    <strong>{quote.status === 'Draft' ? 'Not sent yet' : `Sent ${formatShortDate(quote.sentDate)}`}</strong>
                    <small>
                      {quote.status === 'Accepted' || quote.status === 'Declined'
                        ? `Answered ${formatShortDate(quote.respondedAt ?? '')}`
                        : quote.status === 'Draft'
                          ? 'Draft'
                          : `Valid to ${formatShortDate(quote.validUntil)}`}
                    </small>
                  </span>
                  <span className="quote-cell quote-cell-arrow">
                    <ChevronRight size={17} />
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <QuoteDrawer state={drawer} setState={setDrawer} onClose={() => setDrawer(null)} />
    </div>
  )
}

function QuoteDrawer({
  state,
  setState,
  onClose,
}: {
  state: QuoteDrawerState
  setState: Dispatch<SetStateAction<QuoteDrawerState>>
  onClose: () => void
}) {
  const store = useStore()
  const toast = useToast()
  const last = useRef<NonNullable<QuoteDrawerState>>({ mode: 'new' })
  if (state) last.current = state
  const active = state ?? last.current
  const open = state !== null

  const quote = active.id ? store.quotes.find((item) => item.id === active.id) : undefined
  const customer = quote ? store.customers.find((item) => item.id === quote.customerId) : undefined
  const customers = store.customers

  const [form, setForm] = useState<QuoteFormState>(() => blankForm(customers))
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [confirmDelete, setConfirmDelete] = useState(false)
  const activeKey = `${active.mode}-${active.id ?? 'new'}`

  useEffect(() => {
    if (!state) return
    setErrors({})
    setConfirmDelete(false)
    const target = state.id ? store.quotes.find((item) => item.id === state.id) : undefined
    setForm(state.mode === 'new' || !target ? blankForm(store.customers) : toForm(target))
    // Only re-initialise when the drawer target changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state])

  const update = <K extends keyof QuoteFormState>(key: K, value: QuoteFormState[K]) => {
    setForm((current) => ({ ...current, [key]: value }))
  }

  const changeCustomer = (customerId: string) => {
    const previousTitle = customers.find((item) => item.id === form.customerId)?.projectTitle ?? ''
    const nextCustomer = customers.find((item) => item.id === customerId)
    setForm((current) => ({
      ...current,
      customerId,
      title: current.title.trim() === '' || current.title === previousTitle ? (nextCustomer?.projectTitle ?? current.title) : current.title,
    }))
  }

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const nextErrors: Record<string, string> = {}
    if (!form.customerId || !customers.some((item) => item.id === form.customerId)) nextErrors.customerId = 'Choose a customer for this quotation.'
    if (!form.title.trim()) nextErrors.title = 'Add a short title for the work.'
    const amount = Number(form.amount.replace(/[^0-9.]/g, ''))
    if (!Number.isFinite(amount) || amount <= 0) nextErrors.amount = 'Enter a quotation value greater than zero.'
    if (form.status !== 'Draft') {
      if (!form.sentDate) nextErrors.sentDate = 'Add the date the quote was sent.'
      if (!form.validUntil) nextErrors.validUntil = 'Add the date the quote expires.'
    }
    if (form.sentDate && form.validUntil && form.validUntil < form.sentDate) {
      nextErrors.validUntil = 'The expiry date must be on or after the date sent.'
    }
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    const finalStatus = form.status
    const payload: QuoteInput = {
      customerId: form.customerId,
      title: form.title.trim(),
      scope: form.scope.trim(),
      amount: Math.round(amount),
      status: finalStatus,
      sentDate: finalStatus === 'Draft' && !form.sentDate ? '' : form.sentDate || todayISO(),
      validUntil: form.validUntil,
      responseNote: form.responseNote.trim() || undefined,
      respondedAt:
        finalStatus === 'Accepted' || finalStatus === 'Declined'
          ? (quote?.respondedAt ?? todayISO())
          : undefined,
    }

    if (active.mode === 'new') {
      const created = store.addQuote(payload)
      toast(`Quotation ${created.reference} created.`)
      onClose()
      return
    }
    if (quote) {
      store.updateQuote(quote.id, payload)
      toast(`${quote.reference} updated.`)
      onClose()
    }
  }

  const changeStatus = (status: QuoteStatus) => {
    if (!quote) return
    const patch: Partial<QuoteInput> = { status }
    if (status === 'Accepted' || status === 'Declined') {
      patch.respondedAt = quote.respondedAt ?? todayISO()
      if (!quote.validUntil) patch.validUntil = addDaysISO(14)
    } else {
      patch.respondedAt = undefined
      if (status !== 'Draft' && !quote.sentDate) patch.sentDate = todayISO()
      if (status !== 'Draft' && !quote.validUntil) patch.validUntil = addDaysISO(14)
    }
    store.updateQuote(quote.id, patch)
    const messages: Record<QuoteStatus, string> = {
      Draft: `${quote.reference} moved back to draft.`,
      Pending: `${quote.reference} moved back to pending.`,
      'Followed up': `Follow-up logged on ${quote.reference}.`,
      Accepted: `${quote.reference} accepted. ${cad(quote.amount)} added to won work.`,
      Declined: `${quote.reference} marked declined.`,
    }
    toast(messages[status])
  }

  const deleteQuote = () => {
    if (!quote) return
    store.deleteQuote(quote.id)
    toast(`${quote.reference} deleted.`)
    onClose()
  }

  const title =
    active.mode === 'new' ? 'New quotation' : active.mode === 'edit' ? `Edit ${quote?.reference ?? 'quotation'}` : (quote?.reference ?? 'Quotation')
  const eyebrow = active.mode === 'new' ? 'Quotations' : active.mode === 'edit' ? 'Edit quotation' : 'Quotation record'

  const viewFooter = quote ? (
    confirmDelete ? (
      <div className="confirm-row">
        <span>Delete {quote.reference}? Linked reminders stay, but lose their quote link.</span>
        <div>
          <button type="button" className="btn btn-danger btn-sm" onClick={deleteQuote}>
            Delete
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setConfirmDelete(false)}>
            Keep
          </button>
        </div>
      </div>
    ) : (
      <div className="drawer-actions">
        <button type="button" className="btn btn-danger-ghost btn-sm" onClick={() => setConfirmDelete(true)}>
          <Trash2 size={14} />
          Delete
        </button>
        <span className="drawer-actions-gap" />
        <button type="button" className="btn btn-outline btn-sm" onClick={onClose}>
          Close
        </button>
        <button type="button" className="btn btn-primary btn-sm" onClick={() => setState({ mode: 'edit', id: quote.id })}>
          <Pencil size={14} />
          Edit quotation
        </button>
      </div>
    )
  ) : (
    <div className="drawer-actions">
      <button type="button" className="btn btn-outline btn-sm" onClick={onClose}>
        Close
      </button>
    </div>
  )

  const footer =
    active.mode === 'view' ? (
      viewFooter
    ) : customers.length === 0 ? (
      <div className="drawer-actions">
        <button type="button" className="btn btn-outline btn-sm" onClick={onClose}>
          Close
        </button>
      </div>
    ) : (
      <div className="drawer-actions">
        <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
          Cancel
        </button>
        <button type="submit" form="quote-form" className="btn btn-primary btn-sm">
          {active.mode === 'new' ? 'Create quotation' : 'Save changes'}
        </button>
      </div>
    )

  return (
    <Drawer open={open} onClose={onClose} title={title} eyebrow={eyebrow} footer={footer}>
      {active.mode === 'view' ? (
        quote ? (
          <div className="entity-view" key={activeKey}>
            <div className="quote-view-top">
              <div>
                <span className="quote-view-ref">{quote.reference}</span>
                <h3>{quote.title}</h3>
                <p>{customer?.name ?? 'Unknown customer'}</p>
              </div>
              <div className="quote-view-amount">
                <span>Quotation value</span>
                <strong>{cad(quote.amount)}</strong>
                <QuoteBadge status={quote.status} />
              </div>
            </div>

            {quote.status === 'Pending' && (
              <div className="quote-callout">
                <Send size={17} />
                <div>
                  <strong>Waiting on a reply.</strong>
                  <p>
                    Sent {formatShortDate(quote.sentDate)}. Valid until {formatShortDate(quote.validUntil)}. A check-in now keeps it from going quiet.
                  </p>
                </div>
              </div>
            )}

            <dl className="detail-grid">
              <div>
                <dt>Customer</dt>
                <dd>{customer?.name ?? 'Unknown customer'}</dd>
              </div>
              <div>
                <dt>Project type</dt>
                <dd>{customer?.projectType ?? 'Not set'}</dd>
              </div>
              <div>
                <dt>Sent</dt>
                <dd>{quote.sentDate ? formatShortDate(quote.sentDate) : 'Not sent yet'}</dd>
              </div>
              <div>
                <dt>Valid until</dt>
                <dd>{quote.validUntil ? formatShortDate(quote.validUntil) : 'Not set'}</dd>
              </div>
              <div>
                <dt>Customer responded</dt>
                <dd>{quote.respondedAt ? formatShortDate(quote.respondedAt) : 'No response yet'}</dd>
              </div>
              <div>
                <dt>Status</dt>
                <dd>{quote.status}</dd>
              </div>
            </dl>

            <div className="note-block">
              <span>Scope of works</span>
              <p>{quote.scope || 'No scope recorded yet. Add what is included so the quote is easy to explain on the phone.'}</p>
            </div>

            <div className="note-block">
              <span>Customer response</span>
              <p>{quote.responseNote || 'No response logged yet. Add a note when the customer calls, emails or asks for a change.'}</p>
            </div>

            <div className="quote-actions-row" aria-label="Update quotation status">
              {quote.status === 'Draft' && (
                <button type="button" className="btn btn-primary btn-sm" onClick={() => changeStatus('Pending')}>
                  <Send size={13} />
                  Mark as sent
                </button>
              )}
              {quote.status === 'Pending' && (
                <button type="button" className="btn btn-primary btn-sm" onClick={() => changeStatus('Followed up')}>
                  <Send size={13} />
                  Send follow-up
                </button>
              )}
              {quote.status === 'Followed up' && (
                <>
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => changeStatus('Accepted')}>
                    Mark accepted
                  </button>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => changeStatus('Declined')}>
                    Mark declined
                  </button>
                </>
              )}
              {(quote.status === 'Accepted' || quote.status === 'Declined') && (
                <button type="button" className="btn btn-outline btn-sm" onClick={() => changeStatus('Pending')}>
                  Reopen as pending
                </button>
              )}
            </div>
          </div>
        ) : (
          <EmptyState compact title="Quotation not found." body="This quote may have been deleted. Close this panel and choose another record." />
        )
      ) : customers.length === 0 ? (
        <EmptyState
          compact
          title="Add a customer first."
          body="Every quotation belongs to a customer record. Add one, then come back and price the work."
          action={
            <button type="button" className="btn btn-primary btn-sm" onClick={onClose}>
              Close
            </button>
          }
        />
      ) : (
        <form id="quote-form" className="form" onSubmit={submit} noValidate key={activeKey}>
          <div className="form-grid">
            <Field label="Customer" htmlFor="quote-customer" error={errors.customerId}>
              <SelectInput
                id="quote-customer"
                value={form.customerId}
                onChange={(event) => changeCustomer(event.target.value)}
              >
                {customers.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name} · {item.projectTitle}
                  </option>
                ))}
              </SelectInput>
            </Field>
            <Field label="Quotation value" htmlFor="quote-amount" error={errors.amount}>
              <div className="money-field">
                <span aria-hidden="true">$</span>
                <TextInput
                  id="quote-amount"
                  inputMode="numeric"
                  value={form.amount}
                  onChange={(event) => update('amount', event.target.value)}
                  placeholder="42500"
                  autoComplete="off"
                  invalid={Boolean(errors.amount)}
                />
              </div>
            </Field>
            <Field label="Title" htmlFor="quote-title" error={errors.title} className="field-span">
              <TextInput
                id="quote-title"
                value={form.title}
                onChange={(event) => update('title', event.target.value)}
                placeholder="e.g. Kitchen & rear extension"
                autoComplete="off"
                invalid={Boolean(errors.title)}
              />
            </Field>
            <Field label="Status" htmlFor="quote-status">
              <SelectInput id="quote-status" value={form.status} onChange={(event) => update('status', event.target.value as QuoteStatus)}>
                {QUOTE_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </SelectInput>
            </Field>
            <Field label="Date sent" htmlFor="quote-sent" error={errors.sentDate} optional={form.status === 'Draft'}>
              <TextInput
                id="quote-sent"
                type="date"
                value={form.sentDate}
                onChange={(event) => update('sentDate', event.target.value)}
                invalid={Boolean(errors.sentDate)}
              />
            </Field>
            <Field label="Valid until" htmlFor="quote-valid" error={errors.validUntil} optional={form.status === 'Draft'}>
              <TextInput
                id="quote-valid"
                type="date"
                value={form.validUntil}
                onChange={(event) => update('validUntil', event.target.value)}
                invalid={Boolean(errors.validUntil)}
              />
            </Field>
            <Field
              label="Summary for the list"
              htmlFor="quote-summary"
              optional
              className="field-span"
              hint="Keep it short. The full scope goes below."
            >
              <TextInput
                id="quote-summary"
                value={form.scope}
                onChange={(event) => update('scope', event.target.value)}
                placeholder="Strip-out, steel frame, glazing, kitchen supply and fit, flooring."
                autoComplete="off"
              />
            </Field>
            <Field label="Customer response or notes" htmlFor="quote-response" optional className="field-span" hint="What did they say? What do they still need to decide?">
              <TextArea
                id="quote-response"
                rows={4}
                value={form.responseNote}
                onChange={(event) => update('responseNote', event.target.value)}
                placeholder="e.g. Asked about the tile allowance. Wants to decide after half term."
              />
            </Field>
          </div>
        </form>
      )}
    </Drawer>
  )
}
