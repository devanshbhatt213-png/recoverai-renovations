import { ChevronRight, Pencil, Plus, Search, Trash2, UserPlus } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type Dispatch, type FormEvent, type SetStateAction } from 'react'

import {
  Drawer,
  EmptyState,
  Field,
  QuoteBadge,
  SelectInput,
  StageBadge,
  TextArea,
  TextInput,
  useToast,
} from '../components/ui'
import { cad, formatShortDate, initials, isValidEmail } from '../lib/format'
import { useStore } from '../lib/store'
import {
  CUSTOMER_STAGES,
  LEAD_SOURCES,
  PROJECT_TYPES,
  type Customer,
  type CustomerInput,
  type CustomerStage,
  type LeadSource,
  type ProjectType,
} from '../lib/types'

type CustomerDrawerState = { mode: 'view' | 'edit' | 'new'; id?: string } | null

interface CustomerFormState {
  name: string
  email: string
  phone: string
  address: string
  projectType: ProjectType
  projectTitle: string
  budget: string
  stage: CustomerStage
  source: LeadSource
  notes: string
}

const BLANK_FORM: CustomerFormState = {
  name: '',
  email: '',
  phone: '',
  address: '',
  projectType: 'Kitchen',
  projectTitle: '',
  budget: '',
  stage: 'New enquiry',
  source: 'Referral',
  notes: '',
}

function toForm(customer: Customer): CustomerFormState {
  return {
    name: customer.name,
    email: customer.email,
    phone: customer.phone,
    address: customer.address,
    projectType: customer.projectType,
    projectTitle: customer.projectTitle,
    budget: customer.budget > 0 ? String(customer.budget) : '',
    stage: customer.stage,
    source: customer.source,
    notes: customer.notes,
  }
}

export function Customers() {
  const { customers } = useStore()
  const [query, setQuery] = useState('')
  const [stageFilter, setStageFilter] = useState<'All' | CustomerStage>('All')
  const [typeFilter, setTypeFilter] = useState<'All' | ProjectType>('All')
  const [drawer, setDrawer] = useState<CustomerDrawerState>(null)

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return [...customers]
      .filter((customer) => (stageFilter === 'All' || customer.stage === stageFilter) && (typeFilter === 'All' || customer.projectType === typeFilter))
      .filter((customer) => {
        if (!needle) return true
        return [customer.name, customer.email, customer.phone, customer.projectTitle, customer.address, customer.notes]
          .join(' ')
          .toLowerCase()
          .includes(needle)
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  }, [customers, query, stageFilter, typeFilter])

  const hasFilters = query.trim() !== '' || stageFilter !== 'All' || typeFilter !== 'All'
  const clearFilters = () => {
    setQuery('')
    setStageFilter('All')
    setTypeFilter('All')
  }

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="page-eyebrow">Customers</p>
          <h1>Every enquiry, one record.</h1>
          <p className="page-sub">
            {customers.length} {customers.length === 1 ? 'customer' : 'customers'} with project details, notes and linked quotations.
          </p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setDrawer({ mode: 'new' })}>
            <Plus size={15} />
            Add customer
          </button>
        </div>
      </header>

      <div className="toolbar">
        <div className="toolbar-search">
          <Search size={16} aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search name, project, address or notes"
            aria-label="Search customers"
          />
        </div>
        <div className="toolbar-filters">
          <label className="toolbar-select">
            <span className="sr-only">Filter by stage</span>
            <SelectInput value={stageFilter} onChange={(event) => setStageFilter(event.target.value as 'All' | CustomerStage)}>
              <option value="All">All stages</option>
              {CUSTOMER_STAGES.map((stage) => (
                <option key={stage} value={stage}>
                  {stage}
                </option>
              ))}
            </SelectInput>
          </label>
          <label className="toolbar-select">
            <span className="sr-only">Filter by project type</span>
            <SelectInput value={typeFilter} onChange={(event) => setTypeFilter(event.target.value as 'All' | ProjectType)}>
              <option value="All">All project types</option>
              {PROJECT_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </SelectInput>
          </label>
          {hasFilters && (
            <button type="button" className="toolbar-clear" onClick={clearFilters}>
              Clear filters
            </button>
          )}
        </div>
        <span className="toolbar-count">
          {filtered.length} of {customers.length}
        </span>
      </div>

      {customers.length === 0 ? (
        <div className="panel">
          <EmptyState
            icon={<UserPlus size={22} />}
            title="No customers yet."
            body="Add the next person who walks through the door or calls about a job. A name, a project and a budget is enough to start."
            action={
              <button type="button" className="btn btn-primary" onClick={() => setDrawer({ mode: 'new' })}>
                <Plus size={15} />
                Add your first customer
              </button>
            }
          />
        </div>
      ) : filtered.length === 0 ? (
        <div className="panel">
          <EmptyState
            icon={<Search size={22} />}
            title="No customers match those filters."
            body="Try a shorter search, or clear the filters to see every record again."
            action={
              <button type="button" className="btn btn-outline" onClick={clearFilters}>
                Clear filters
              </button>
            }
          />
        </div>
      ) : (
        <div className="table-panel">
          <div className="cust-row cust-row-head" aria-hidden="true">
            <span>Customer</span>
            <span>Project</span>
            <span>Stage</span>
            <span>Budget</span>
            <span>Source</span>
            <span />
          </div>
          <ul className="cust-rows">
            {filtered.map((customer) => (
              <li key={customer.id}>
                <button
                  type="button"
                  className="cust-row"
                  onClick={() => setDrawer({ mode: 'view', id: customer.id })}
                  aria-label={`Open ${customer.name}, ${customer.projectTitle}`}
                >
                  <span className="cust-cell cust-cell-name">
                    <span className="avatar">{initials(customer.name)}</span>
                    <span>
                      <strong>{customer.name}</strong>
                      <small>{customer.email || customer.phone || 'No contact details yet'}</small>
                    </span>
                  </span>
                  <span className="cust-cell cust-cell-project">
                    <strong>{customer.projectTitle}</strong>
                    <small>
                      {customer.projectType} · Added {formatShortDate(customer.createdAt)}
                    </small>
                  </span>
                  <span className="cust-cell cust-cell-stage">
                    <StageBadge stage={customer.stage} />
                  </span>
                  <span className="cust-cell cust-cell-budget">{cad(customer.budget)}</span>
                  <span className="cust-cell cust-cell-source">{customer.source}</span>
                  <span className="cust-cell cust-cell-arrow">
                    <ChevronRight size={17} />
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <CustomerDrawer state={drawer} setState={setDrawer} onClose={() => setDrawer(null)} />
    </div>
  )
}

function CustomerDrawer({
  state,
  setState,
  onClose,
}: {
  state: CustomerDrawerState
  setState: Dispatch<SetStateAction<CustomerDrawerState>>
  onClose: () => void
}) {
  const store = useStore()
  const toast = useToast()
  const last = useRef<NonNullable<CustomerDrawerState>>({ mode: 'new' })
  if (state) last.current = state
  const active = state ?? last.current
  const open = state !== null

  const customer = active.id ? store.customers.find((item) => item.id === active.id) : undefined
  const linkedQuotes = customer ? store.quotes.filter((quote) => quote.customerId === customer.id) : []

  const [form, setForm] = useState<CustomerFormState>(BLANK_FORM)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [confirmDelete, setConfirmDelete] = useState(false)
  const activeKey = `${active.mode}-${active.id ?? 'new'}`

  useEffect(() => {
    if (!state) return
    setErrors({})
    setConfirmDelete(false)
    const target = state.id ? store.customers.find((item) => item.id === state.id) : undefined
    setForm(state.mode === 'new' || !target ? BLANK_FORM : toForm(target))
    // Only re-initialise when the drawer target changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state])

  const update = <K extends keyof CustomerFormState>(key: K, value: CustomerFormState[K]) => {
    setForm((current) => ({ ...current, [key]: value }))
  }

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const nextErrors: Record<string, string> = {}
    if (!form.name.trim()) nextErrors.name = 'Add the customer’s name.'
    if (form.email.trim() && !isValidEmail(form.email)) nextErrors.email = 'Enter a valid email address, or leave it blank.'
    if (!form.projectTitle.trim()) nextErrors.projectTitle = 'Give the project a short name.'
    const budget = Number(form.budget.replace(/[^0-9.]/g, ''))
    if (form.budget.trim() !== '' && (!Number.isFinite(budget) || budget < 0)) nextErrors.budget = 'Enter a budget of zero or more, or leave it blank.'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    const payload: CustomerInput = {
      name: form.name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      address: form.address.trim(),
      projectType: form.projectType,
      projectTitle: form.projectTitle.trim(),
      budget: Number.isFinite(budget) ? Math.round(budget) : 0,
      stage: form.stage,
      source: form.source,
      notes: form.notes.trim(),
    }

    if (active.mode === 'new') {
      const created = store.addCustomer(payload)
      toast(`${created.name} added to customers.`)
      onClose()
      return
    }
    if (customer) {
      store.updateCustomer(customer.id, payload)
      toast(`${payload.name} updated.`)
      onClose()
    }
  }

  const deleteCustomer = () => {
    if (!customer) return
    store.deleteCustomer(customer.id)
    toast(`${customer.name} and related records deleted.`)
    onClose()
  }

  const title = active.mode === 'new' ? 'Add customer' : active.mode === 'edit' ? 'Edit customer' : (customer?.name ?? 'Customer record')
  const eyebrow = active.mode === 'new' ? 'New record' : active.mode === 'edit' ? 'Edit record' : 'Customer record'

  const footer =
    active.mode === 'view' ? (
      customer ? (
        confirmDelete ? (
          <div className="confirm-row">
            <span>Delete {customer.name} and their quotes and reminders?</span>
            <div>
              <button type="button" className="btn btn-danger btn-sm" onClick={deleteCustomer}>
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
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => active.id && setState({ mode: 'edit', id: active.id })}
            >
              <Pencil size={14} />
              Edit customer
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
    ) : (
      <div className="drawer-actions">
        <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
          Cancel
        </button>
        <button type="submit" form="customer-form" className="btn btn-primary btn-sm">
          {active.mode === 'new' ? 'Add customer' : 'Save changes'}
        </button>
      </div>
    )

  return (
    <Drawer open={open} onClose={onClose} title={title} eyebrow={eyebrow} footer={footer}>
      {active.mode === 'view' ? (
        customer ? (
          <div className="entity-view" key={activeKey}>
            <div className="entity-hero">
              <span className="avatar avatar-lg">{initials(customer.name)}</span>
              <div>
                <h3>{customer.name}</h3>
                <p>{customer.projectTitle}</p>
              </div>
              <StageBadge stage={customer.stage} />
            </div>

            <dl className="detail-grid">
              <div>
                <dt>Budget</dt>
                <dd>{customer.budget > 0 ? cad(customer.budget) : 'Not set'}</dd>
              </div>
              <div>
                <dt>Project type</dt>
                <dd>{customer.projectType}</dd>
              </div>
              <div>
                <dt>Source</dt>
                <dd>{customer.source}</dd>
              </div>
              <div>
                <dt>Added</dt>
                <dd>{customer.createdAt ? formatShortDate(customer.createdAt) : 'Today'}</dd>
              </div>
              <div>
                <dt>Email</dt>
                <dd>{customer.email || 'Not provided'}</dd>
              </div>
              <div>
                <dt>Phone</dt>
                <dd>{customer.phone || 'Not provided'}</dd>
              </div>
              <div className="detail-span">
                <dt>Address</dt>
                <dd>{customer.address || 'Not provided'}</dd>
              </div>
            </dl>

            <div className="note-block">
              <span>Project notes</span>
              <p>{customer.notes || 'No project notes yet. Add access details, finish choices and anything the customer has asked for.'}</p>
            </div>

            <div className="linked-block">
              <header>
                <h4>Quotations</h4>
                <span>{linkedQuotes.length}</span>
              </header>
              {linkedQuotes.length > 0 ? (
                <ul className="mini-quote-list">
                  {linkedQuotes.map((quote) => (
                    <li key={quote.id}>
                      <div>
                        <strong>
                          {quote.reference} · {quote.title}
                        </strong>
                        <span>
                          {quote.status === 'Draft' ? 'Not sent yet' : `Sent ${formatShortDate(quote.sentDate)}`} · Valid to {formatShortDate(quote.validUntil)}
                        </span>
                      </div>
                      <div className="mini-quote-side">
                        <strong>{cad(quote.amount)}</strong>
                        <QuoteBadge status={quote.status} />
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="muted-copy">No quotations yet. Create one from the Quotations page and it will link to this record automatically.</p>
              )}
            </div>
          </div>
        ) : (
          <EmptyState compact title="Customer not found." body="This record may have been deleted. Close this panel and choose another customer." />
        )
      ) : (
        <form id="customer-form" className="form" onSubmit={submit} noValidate key={activeKey}>
          <div className="form-grid">
            <Field label="Full name" htmlFor="customer-name" error={errors.name}>
              <TextInput
                id="customer-name"
                value={form.name}
                onChange={(event) => update('name', event.target.value)}
                placeholder="e.g. Emma Whitfield"
                autoComplete="off"
                invalid={Boolean(errors.name)}
              />
            </Field>
            <Field label="Email" htmlFor="customer-email" error={errors.email} optional>
              <TextInput
                id="customer-email"
                type="email"
                value={form.email}
                onChange={(event) => update('email', event.target.value)}
                placeholder="name@example.com"
                autoComplete="off"
                invalid={Boolean(errors.email)}
              />
            </Field>
            <Field label="Phone" htmlFor="customer-phone" optional>
              <TextInput
                id="customer-phone"
                type="tel"
                value={form.phone}
                onChange={(event) => update('phone', event.target.value)}
                placeholder="(416) 555-0000"
                autoComplete="off"
              />
            </Field>
            <Field label="Budget" htmlFor="customer-budget" error={errors.budget} hint="Whole dollars. Leave blank if the budget is not set." optional>
              <div className="money-field">
                <span aria-hidden="true">$</span>
                <TextInput
                  id="customer-budget"
                  inputMode="numeric"
                  value={form.budget}
                  onChange={(event) => update('budget', event.target.value)}
                  placeholder="25000"
                  autoComplete="off"
                  invalid={Boolean(errors.budget)}
                />
              </div>
            </Field>
            <Field label="Project title" htmlFor="customer-project" error={errors.projectTitle}>
              <TextInput
                id="customer-project"
                value={form.projectTitle}
                onChange={(event) => update('projectTitle', event.target.value)}
                placeholder="e.g. Kitchen & rear extension"
                autoComplete="off"
                invalid={Boolean(errors.projectTitle)}
              />
            </Field>
            <Field label="Project type" htmlFor="customer-type">
              <SelectInput id="customer-type" value={form.projectType} onChange={(event) => update('projectType', event.target.value as ProjectType)}>
                {PROJECT_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </SelectInput>
            </Field>
            <Field label="Stage" htmlFor="customer-stage">
              <SelectInput id="customer-stage" value={form.stage} onChange={(event) => update('stage', event.target.value as CustomerStage)}>
                {CUSTOMER_STAGES.map((stage) => (
                  <option key={stage} value={stage}>
                    {stage}
                  </option>
                ))}
              </SelectInput>
            </Field>
            <Field label="How did they find you?" htmlFor="customer-source">
              <SelectInput id="customer-source" value={form.source} onChange={(event) => update('source', event.target.value as LeadSource)}>
                {LEAD_SOURCES.map((source) => (
                  <option key={source} value={source}>
                    {source}
                  </option>
                ))}
              </SelectInput>
            </Field>
            <Field label="Site address" htmlFor="customer-address" optional className="field-span">
              <TextInput
                id="customer-address"
                value={form.address}
                onChange={(event) => update('address', event.target.value)}
                placeholder="Street, city, postcode"
                autoComplete="off"
              />
            </Field>
            <Field label="Project notes" htmlFor="customer-notes" optional className="field-span" hint="Access, finish choices, timing, anything the customer has asked for.">
              <TextArea
                id="customer-notes"
                rows={4}
                value={form.notes}
                onChange={(event) => update('notes', event.target.value)}
                placeholder="e.g. Want to start before the end of February. Architect drawings received."
              />
            </Field>
          </div>
        </form>
      )}
    </Drawer>
  )
}
