import { CalendarClock, Check, MessageSquareText, Plus, Trash2 } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { useLocation, useNavigate } from 'react-router'

import {
  Drawer,
  EmptyState,
  Field,
  SelectInput,
  TextArea,
  TextInput,
  useToast,
} from '../components/ui'
import { addDaysISO, dueLabel, formatShortDate, timeAgo, todayISO } from '../lib/format'
import { useStore } from '../lib/store'
import type { TemplateId } from '../lib/templates'
import { CHANNELS, type Channel, type FollowUp, type FollowUpInput } from '../lib/types'

type FollowUpDrawerState = { mode: 'new' | 'edit'; id?: string } | null

interface FollowUpFormState {
  title: string
  customerId: string
  quoteId: string
  channel: Channel
  dueDate: string
  note: string
}

function blankForm(customers: { id: string }[]): FollowUpFormState {
  return {
    title: '',
    customerId: customers[0]?.id ?? '',
    quoteId: '',
    channel: 'Email',
    dueDate: addDaysISO(2),
    note: '',
  }
}

function toForm(item: FollowUp): FollowUpFormState {
  return {
    title: item.title,
    customerId: item.customerId,
    quoteId: item.quoteId ?? '',
    channel: item.channel,
    dueDate: item.dueDate,
    note: item.note,
  }
}

export function FollowUps() {
  const store = useStore()
  const location = useLocation()
  const navigate = useNavigate()
  const toast = useToast()
  const [drawer, setDrawer] = useState<FollowUpDrawerState>(null)

  const { customers, quotes, followUps, toggleFollowUp } = store
  const customerName = (id: string) => customers.find((customer) => customer.id === id)?.name ?? 'Unknown customer'
  const quoteRef = (id?: string) => quotes.find((quote) => quote.id === id)?.reference
  const today = todayISO()

  useEffect(() => {
    const routeState = location.state as { create?: boolean } | null
    if (routeState?.create) {
      setDrawer({ mode: 'new' })
      navigate(location.pathname, { replace: true, state: null })
    }
  }, [location.state, location.pathname, navigate])

  const groups = useMemo(() => {
    const open = followUps.filter((item) => !item.completed)
    return {
      overdue: open.filter((item) => item.dueDate < today).sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
      today: open.filter((item) => item.dueDate === today).sort((a, b) => a.title.localeCompare(b.title)),
      upcoming: open.filter((item) => item.dueDate > today).sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
      completed: followUps
        .filter((item) => item.completed)
        .sort((a, b) => (b.completedAt ?? b.dueDate).localeCompare(a.completedAt ?? a.dueDate))
        .slice(0, 8),
    }
  }, [followUps, today])

  const openCount = groups.overdue.length + groups.today.length + groups.upcoming.length
  const attentionCount = groups.overdue.length + groups.today.length

  const draftMessage = (item: FollowUp) => {
    const customer = customers.find((entry) => entry.id === item.customerId)
    const quote = quotes.find((entry) => entry.id === item.quoteId)
    let templateId: TemplateId = 'general'
    if (quote) {
      templateId = customer?.projectType === 'Bathroom' ? 'bathroom' : customer?.projectType === 'Kitchen' || customer?.projectType === 'Extension' ? 'kitchen' : 'unanswered'
    }
    navigate('/app/messages', {
      state: { templateId, customerId: item.customerId, quoteId: quote?.id ?? '', fromReminder: item.title },
    })
  }

  const renderRow = (item: FollowUp, tone: 'overdue' | 'today' | 'upcoming' | 'done') => {
    const late = tone === 'overdue'
    return (
      <li key={item.id} className={`fu-row ${item.completed ? 'is-done' : ''} ${late ? 'is-overdue' : ''}`}>
        <button
          type="button"
          className="check-btn"
          aria-label={item.completed ? `Reopen reminder: ${item.title}` : `Mark complete: ${item.title}`}
          aria-pressed={item.completed}
          onClick={() => {
            toggleFollowUp(item.id)
            if (!item.completed) toast('Reminder completed.')
          }}
        >
          {item.completed && <Check size={12} strokeWidth={2.6} />}
        </button>
        <button type="button" className="fu-main" onClick={() => setDrawer({ mode: 'edit', id: item.id })}>
          <strong>{item.title}</strong>
          <span className="fu-meta">
            {customerName(item.customerId)}
            {item.quoteId && quoteRef(item.quoteId) ? ` · ${quoteRef(item.quoteId)}` : ''} · {item.channel}
          </span>
          {item.note && <p>{item.note}</p>}
        </button>
        <div className="fu-side">
          <span className={`fu-due ${late ? 'is-late' : ''} ${tone === 'done' ? 'is-done' : ''}`}>
            {item.completed ? `Done ${timeAgo(item.completedAt ?? item.dueDate)}` : dueLabel(item.dueDate)}
          </span>
          {!item.completed && (
            <button type="button" className="btn btn-outline btn-xs" onClick={() => draftMessage(item)}>
              <MessageSquareText size={13} />
              Draft message
            </button>
          )}
        </div>
      </li>
    )
  }

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="page-eyebrow">Follow-ups</p>
          <h1>Quiet quotes need a next step.</h1>
          <p className="page-sub">
            {openCount} open {openCount === 1 ? 'reminder' : 'reminders'} · {attentionCount} due today or overdue.
          </p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setDrawer({ mode: 'new' })}>
            <Plus size={15} />
            New reminder
          </button>
        </div>
      </header>

      <section className="fu-summary" aria-label="Reminder summary">
        <div className={groups.overdue.length > 0 ? 'is-alert' : ''}>
          <span>Overdue</span>
          <strong>{groups.overdue.length}</strong>
          <small>{groups.overdue.length === 0 ? 'All caught up' : 'Deal with these first'}</small>
        </div>
        <div>
          <span>Due today</span>
          <strong>{groups.today.length}</strong>
          <small>{groups.today.length === 0 ? 'Nothing left for today' : 'On your list for today'}</small>
        </div>
        <div>
          <span>Upcoming</span>
          <strong>{groups.upcoming.length}</strong>
          <small>{groups.upcoming.length === 0 ? 'No future reminders' : 'Booked in ahead'}</small>
        </div>
        <div>
          <span>Completed</span>
          <strong>{followUps.filter((item) => item.completed).length}</strong>
          <small>Marked done in total</small>
        </div>
      </section>

      {followUps.length === 0 ? (
        <div className="panel">
          <EmptyState
            icon={<CalendarClock size={22} />}
            title="No reminders yet."
            body="Quiet quotes are not closed. They are waiting for someone to ask again. Set your first reminder and pick a date."
            action={
              <button type="button" className="btn btn-primary" onClick={() => setDrawer({ mode: 'new' })}>
                <Plus size={15} />
                Create a reminder
              </button>
            }
          />
        </div>
      ) : (
        <div className="fu-sections">
          {groups.overdue.length > 0 && (
            <section className="panel fu-panel">
              <header className="fu-head">
                <div>
                  <h2>
                    Overdue <em>{groups.overdue.length}</em>
                  </h2>
                  <p>These slipped past their date. Start here.</p>
                </div>
              </header>
              <ul className="fu-list">{groups.overdue.map((item) => renderRow(item, 'overdue'))}</ul>
            </section>
          )}

          <section className="panel fu-panel">
            <header className="fu-head">
              <div>
                <h2>
                  Today <em>{groups.today.length}</em>
                </h2>
                <p>{groups.today.length === 0 ? 'Nothing due today.' : 'A short list. Finish it and the day is yours.'}</p>
              </div>
            </header>
            {groups.today.length === 0 ? (
              <p className="fu-empty-line">
                Nothing due today. {openCount === 0 ? 'Add a reminder for the next quote you want to chase.' : 'The next reminder is listed below.'}
              </p>
            ) : (
              <ul className="fu-list">{groups.today.map((item) => renderRow(item, 'today'))}</ul>
            )}
          </section>

          {groups.upcoming.length > 0 && (
            <section className="panel fu-panel">
              <header className="fu-head">
                <div>
                  <h2>
                    Upcoming <em>{groups.upcoming.length}</em>
                  </h2>
                  <p>Already on the calendar.</p>
                </div>
              </header>
              <ul className="fu-list">{groups.upcoming.map((item) => renderRow(item, 'upcoming'))}</ul>
            </section>
          )}

          {groups.completed.length > 0 && (
            <section className="panel fu-panel fu-panel-done">
              <header className="fu-head">
                <div>
                  <h2>Recently completed</h2>
                  <p>Proof that the follow-ups happened.</p>
                </div>
              </header>
              <ul className="fu-list">{groups.completed.map((item) => renderRow(item, 'done'))}</ul>
            </section>
          )}
        </div>
      )}

      <FollowUpDrawer state={drawer} onClose={() => setDrawer(null)} />
    </div>
  )
}

function FollowUpDrawer({
  state,
  onClose,
}: {
  state: FollowUpDrawerState
  onClose: () => void
}) {
  const store = useStore()
  const toast = useToast()
  const last = useRef<NonNullable<FollowUpDrawerState>>({ mode: 'new' })
  if (state) last.current = state
  const active = state ?? last.current
  const open = state !== null

  const item = active.id ? store.followUps.find((entry) => entry.id === active.id) : undefined
  const customers = store.customers
  const quotes = store.quotes

  const [form, setForm] = useState<FollowUpFormState>(() => blankForm(customers))
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [confirmDelete, setConfirmDelete] = useState(false)
  const activeKey = `${active.mode}-${active.id ?? 'new'}`

  useEffect(() => {
    if (!state) return
    setErrors({})
    setConfirmDelete(false)
    const target = state.id ? store.followUps.find((entry) => entry.id === state.id) : undefined
    setForm(state.mode === 'new' || !target ? blankForm(store.customers) : toForm(target))
    // Only re-initialise when the drawer target changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state])

  const update = <K extends keyof FollowUpFormState>(key: K, value: FollowUpFormState[K]) => {
    setForm((current) => ({ ...current, [key]: value }))
  }

  const customerQuotes = quotes.filter((quote) => quote.customerId === form.customerId)

  const changeCustomer = (customerId: string) => {
    setForm((current) => {
      const quoteStillValid = quotes.some((quote) => quote.id === current.quoteId && quote.customerId === customerId)
      return { ...current, customerId, quoteId: quoteStillValid ? current.quoteId : '' }
    })
  }

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const nextErrors: Record<string, string> = {}
    if (!form.title.trim()) nextErrors.title = 'Give the reminder a clear title.'
    if (!form.customerId || !customers.some((customer) => customer.id === form.customerId)) nextErrors.customerId = 'Choose the customer this reminder is about.'
    if (!form.dueDate) nextErrors.dueDate = 'Pick a date for this reminder.'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    const payload: FollowUpInput = {
      title: form.title.trim(),
      customerId: form.customerId,
      quoteId: form.quoteId || undefined,
      channel: form.channel,
      dueDate: form.dueDate,
      note: form.note.trim(),
    }

    if (active.mode === 'new') {
      store.addFollowUp(payload)
      toast(`Reminder set for ${formatShortDate(form.dueDate)}.`)
      onClose()
      return
    }
    if (item) {
      store.updateFollowUp(item.id, payload)
      toast('Reminder updated.')
      onClose()
    }
  }

  const toggleComplete = () => {
    if (!item) return
    store.toggleFollowUp(item.id)
    toast(item.completed ? 'Reminder reopened.' : 'Reminder completed.')
  }

  const deleteItem = () => {
    if (!item) return
    store.deleteFollowUp(item.id)
    toast('Reminder deleted.')
    onClose()
  }

  const title = active.mode === 'new' ? 'New reminder' : 'Reminder'
  const eyebrow = active.mode === 'new' ? 'Follow-ups' : item ? dueLabel(item.dueDate) : 'Follow-up'

  const footer =
    active.mode === 'edit' && item ? (
      confirmDelete ? (
        <div className="confirm-row">
          <span>Delete this reminder?</span>
          <div>
            <button type="button" className="btn btn-danger btn-sm" onClick={deleteItem}>
              Delete
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setConfirmDelete(false)}>
              Keep
            </button>
          </div>
        </div>
      ) : (
        <div className="drawer-actions">
          <button type="button" className="btn btn-danger-ghost btn-sm" onClick={() => setConfirmDelete(true)} aria-label="Delete reminder">
            <Trash2 size={14} />
          </button>
          <span className="drawer-actions-gap" />
          <button type="button" className="btn btn-outline btn-sm" onClick={toggleComplete}>
            {item.completed ? 'Reopen reminder' : 'Mark complete'}
          </button>
          <button type="submit" form="followup-form" className="btn btn-primary btn-sm">
            Save changes
          </button>
        </div>
      )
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
        <button type="submit" form="followup-form" className="btn btn-primary btn-sm">
          Create reminder
        </button>
      </div>
    )

  return (
    <Drawer open={open} onClose={onClose} title={title} eyebrow={eyebrow} footer={footer}>
      {customers.length === 0 ? (
        <EmptyState
          compact
          title="Add a customer first."
          body="Every reminder belongs to a customer, so you always know who to call and why."
          action={
            <button type="button" className="btn btn-primary btn-sm" onClick={onClose}>
              Close
            </button>
          }
        />
      ) : active.mode === 'edit' && !item ? (
        <EmptyState compact title="Reminder not found." body="This reminder may have been deleted. Close this panel and choose another." />
      ) : (
        <form id="followup-form" className="form" onSubmit={submit} noValidate key={activeKey}>
          {item && active.mode === 'edit' && (
            <div className={`fu-drawer-status ${item.completed ? 'is-done' : ''}`}>
              <span className="fu-drawer-status-dot" />
              <div>
                <strong>{item.completed ? 'Completed' : dueLabel(item.dueDate)}</strong>
                <p>
                  {item.completed
                    ? `Marked done ${timeAgo(item.completedAt ?? item.dueDate)}. Reopen it if the quote is still waiting.`
                    : `Due ${formatShortDate(item.dueDate)}. ${item.channel === 'Phone' ? 'Pick up the phone.' : `Send it by ${item.channel.toLowerCase()}.`}`}
                </p>
              </div>
            </div>
          )}

          <div className="form-grid">
            <Field label="Reminder title" htmlFor="followup-title" error={errors.title} className="field-span">
              <TextInput
                id="followup-title"
                value={form.title}
                onChange={(event) => update('title', event.target.value)}
                placeholder="e.g. Check in on the kitchen quote"
                autoComplete="off"
                invalid={Boolean(errors.title)}
              />
            </Field>
            <Field label="Customer" htmlFor="followup-customer" error={errors.customerId}>
              <SelectInput id="followup-customer" value={form.customerId} onChange={(event) => changeCustomer(event.target.value)}>
                {customers.map((customer) => (
                  <option key={customer.id} value={customer.id}>
                    {customer.name} · {customer.projectTitle}
                  </option>
                ))}
              </SelectInput>
            </Field>
            <Field label="Linked quotation" htmlFor="followup-quote" optional hint={customerQuotes.length === 0 ? 'This customer has no quotes yet.' : 'Links the reminder to a quote and its value.'}>
              <SelectInput id="followup-quote" value={form.quoteId} onChange={(event) => update('quoteId', event.target.value)}>
                <option value="">No linked quote</option>
                {customerQuotes.map((quote) => (
                  <option key={quote.id} value={quote.id}>
                    {quote.reference} · {quote.title}
                  </option>
                ))}
              </SelectInput>
            </Field>
            <Field label="Channel" htmlFor="followup-channel">
              <SelectInput id="followup-channel" value={form.channel} onChange={(event) => update('channel', event.target.value as Channel)}>
                {CHANNELS.map((channel) => (
                  <option key={channel} value={channel}>
                    {channel}
                  </option>
                ))}
              </SelectInput>
            </Field>
            <Field label="Due date" htmlFor="followup-due" error={errors.dueDate}>
              <TextInput
                id="followup-due"
                type="date"
                value={form.dueDate}
                onChange={(event) => update('dueDate', event.target.value)}
                invalid={Boolean(errors.dueDate)}
              />
            </Field>
            <Field label="What is this reminder for?" htmlFor="followup-note" optional className="field-span" hint="A line for future you. It also shapes the message draft.">
              <TextArea
                id="followup-note"
                rows={4}
                value={form.note}
                onChange={(event) => update('note', event.target.value)}
                placeholder="e.g. Ask if they have questions about the glazing. Mention the February install window."
              />
            </Field>
          </div>
        </form>
      )}
    </Drawer>
  )
}
