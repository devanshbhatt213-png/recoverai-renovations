import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'

import { cad, todayISO, uid } from './format'
import { createSeedData } from './seed'
import type {
  ActivityKind,
  AppData,
  Customer,
  CustomerInput,
  CustomerStage,
  FollowUp,
  FollowUpInput,
  Quote,
  QuoteInput,
  QuoteStatus,
} from './types'

const STORAGE_KEY = 'recoverai.renovations.v2'

function loadData(): AppData {
  if (typeof window === 'undefined') return createSeedData()
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return createSeedData()
    const parsed = JSON.parse(raw) as Partial<AppData>
    if (
      !Array.isArray(parsed.customers) ||
      !Array.isArray(parsed.quotes) ||
      !Array.isArray(parsed.followUps) ||
      !Array.isArray(parsed.activities)
    ) {
      return createSeedData()
    }
    return {
      customers: parsed.customers,
      quotes: parsed.quotes,
      followUps: parsed.followUps,
      activities: parsed.activities,
    }
  } catch {
    return createSeedData()
  }
}

function addActivity(data: AppData, kind: ActivityKind, text: string, customerId?: string): AppData {
  return {
    ...data,
    activities: [
      { id: uid('a'), kind, text, at: new Date().toISOString(), customerId },
      ...data.activities,
    ].slice(0, 80),
  }
}

function nextReference(quotes: Quote[]): string {
  const highest = quotes.reduce((max, quote) => {
    const numeric = Number(quote.reference.replace(/[^\d]/g, ''))
    return Number.isFinite(numeric) && numeric > max ? numeric : max
  }, 1051)
  return `Q-${highest + 1}`
}

function nextStage(current: CustomerStage, quote: Quote, siblings: Quote[]): CustomerStage {
  if (quote.status === 'Accepted') return 'Won'
  if (quote.status === 'Followed up') return current === 'Won' || current === 'Lost' ? current : 'Follow-up'
  if (quote.status === 'Pending') {
    return current === 'New enquiry' || current === 'Consultation' || current === 'Follow-up' || current === 'Lost'
      ? 'Quote sent'
      : current
  }
  if (quote.status === 'Declined') {
    const hasOtherLiveQuote = siblings.some(
      (item) => item.id !== quote.id && (item.status === 'Pending' || item.status === 'Followed up' || item.status === 'Accepted'),
    )
    return hasOtherLiveQuote ? current : 'Lost'
  }
  return current
}

function statusMessage(status: QuoteStatus, quote: Quote, customerName: string): { kind: ActivityKind; text: string } {
  switch (status) {
    case 'Accepted':
      return { kind: 'won', text: `${quote.reference} accepted by ${customerName}. ${cad(quote.amount)} added to won work.` }
    case 'Declined':
      return { kind: 'quote', text: `${quote.reference} declined by ${customerName}.` }
    case 'Followed up':
      return { kind: 'followup', text: `Follow-up logged on ${quote.reference} for ${customerName}.` }
    case 'Pending':
      return { kind: 'quote', text: `${quote.reference} is back in the pending pile for ${customerName}.` }
    default:
      return { kind: 'quote', text: `${quote.reference} moved back to draft for ${customerName}.` }
  }
}

interface StoreValue extends AppData {
  addCustomer: (input: CustomerInput) => Customer
  updateCustomer: (id: string, patch: Partial<CustomerInput>) => void
  deleteCustomer: (id: string) => void
  addQuote: (input: QuoteInput) => Quote
  updateQuote: (id: string, patch: Partial<QuoteInput>) => void
  deleteQuote: (id: string) => void
  addFollowUp: (input: FollowUpInput) => FollowUp
  updateFollowUp: (id: string, patch: Partial<FollowUpInput>) => void
  toggleFollowUp: (id: string) => void
  deleteFollowUp: (id: string) => void
  resetDemo: () => void
}

const StoreContext = createContext<StoreValue | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(() => loadData())

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
    } catch {
      // Storage can be full or blocked. The app still works for this session.
    }
  }, [data])

  const value = useMemo<StoreValue>(() => {
    const addCustomer: StoreValue['addCustomer'] = (input) => {
      const customer: Customer = { ...input, id: uid('c'), createdAt: new Date().toISOString().slice(0, 10) }
      setData((current) => {
        const next = { ...current, customers: [customer, ...current.customers] }
        return addActivity(next, 'customer', `${customer.name} added as ${customer.stage.toLowerCase()} for ${customer.projectTitle.toLowerCase()}.`, customer.id)
      })
      return customer
    }

    const updateCustomer: StoreValue['updateCustomer'] = (id, patch) => {
      setData((current) => {
        const previous = current.customers.find((customer) => customer.id === id)
        const next = {
          ...current,
          customers: current.customers.map((customer) => (customer.id === id ? { ...customer, ...patch } : customer)),
        }
        if (previous && patch.stage && patch.stage !== previous.stage) {
          return addActivity(next, 'customer', `${previous.name} moved to ${patch.stage.toLowerCase()}.`, id)
        }
        return next
      })
    }

    const deleteCustomer: StoreValue['deleteCustomer'] = (id) => {
      setData((current) => {
        const customer = current.customers.find((item) => item.id === id)
        const next: AppData = {
          customers: current.customers.filter((item) => item.id !== id),
          quotes: current.quotes.filter((quote) => quote.customerId !== id),
          followUps: current.followUps.filter((item) => item.customerId !== id),
          activities: current.activities.filter((activity) => activity.customerId !== id),
        }
        return customer ? addActivity(next, 'customer', `${customer.name} and related records were removed.`) : next
      })
    }

    const addQuote: StoreValue['addQuote'] = (input) => {
      const reference = input.reference?.trim() || nextReference(data.quotes)
      const quote: Quote = {
        ...input,
        reference,
        id: uid('q'),
        createdAt: new Date().toISOString().slice(0, 10),
      }
      setData((current) => {
        const customer = current.customers.find((item) => item.id === quote.customerId)
        const name = customer?.name ?? 'customer'
        let next: AppData = { ...current, quotes: [quote, ...current.quotes] }
        if (customer) {
          const stage = nextStage(customer.stage, quote, next.quotes.filter((item) => item.customerId === customer.id))
          next = {
            ...next,
            customers: next.customers.map((item) => (item.id === customer.id ? { ...item, stage } : item)),
          }
        }
        const text =
          quote.status === 'Draft'
            ? `Draft ${quote.reference} created for ${name}.`
            : quote.status === 'Accepted'
              ? `${quote.reference} recorded as accepted by ${name}. ${cad(quote.amount)} added to won work.`
              : `${quote.reference} logged for ${name} at ${cad(quote.amount)} (${quote.status.toLowerCase()}).`
        next = addActivity(next, quote.status === 'Accepted' ? 'won' : 'quote', text, quote.customerId)
        return next
      })
      return quote
    }

    const updateQuote: StoreValue['updateQuote'] = (id, patch) => {
      setData((current) => {
        const previous = current.quotes.find((quote) => quote.id === id)
        if (!previous) return current
        const updated: Quote = { ...previous, ...patch }
        const customer = current.customers.find((item) => item.id === updated.customerId)
        let next: AppData = {
          ...current,
          quotes: current.quotes.map((quote) => (quote.id === id ? updated : quote)),
        }
        if (customer) {
          const stage = nextStage(customer.stage, updated, next.quotes.filter((item) => item.customerId === customer.id))
          if (stage !== customer.stage) {
            next = {
              ...next,
              customers: next.customers.map((item) => (item.id === customer.id ? { ...item, stage } : item)),
            }
          }
        }
        if (patch.status && patch.status !== previous.status) {
          const message = statusMessage(patch.status, updated, customer?.name ?? 'customer')
          next = addActivity(next, message.kind, message.text, updated.customerId)
        }
        return next
      })
    }

    const deleteQuote: StoreValue['deleteQuote'] = (id) => {
      setData((current) => {
        const quote = current.quotes.find((item) => item.id === id)
        if (!quote) return current
        const customer = current.customers.find((item) => item.id === quote.customerId)
        const next: AppData = {
          ...current,
          quotes: current.quotes.filter((item) => item.id !== id),
          followUps: current.followUps.map((item) => (item.quoteId === id ? { ...item, quoteId: undefined } : item)),
        }
        return addActivity(next, 'quote', `${quote.reference} deleted from ${customer?.name ?? 'the pipeline'}.`, quote.customerId)
      })
    }

    const addFollowUp: StoreValue['addFollowUp'] = (input) => {
      const followUp: FollowUp = { ...input, id: uid('f'), completed: false }
      setData((current) => {
        const customer = current.customers.find((item) => item.id === followUp.customerId)
        const next = { ...current, followUps: [followUp, ...current.followUps] }
        return addActivity(next, 'followup', `Reminder set: ${followUp.title.toLowerCase()}${customer ? ` (${customer.name})` : ''}.`, followUp.customerId)
      })
      return followUp
    }

    const updateFollowUp: StoreValue['updateFollowUp'] = (id, patch) => {
      setData((current) => ({
        ...current,
        followUps: current.followUps.map((item) => (item.id === id ? { ...item, ...patch } : item)),
      }))
    }

    const toggleFollowUp: StoreValue['toggleFollowUp'] = (id) => {
      setData((current) => {
        const item = current.followUps.find((followUp) => followUp.id === id)
        if (!item) return current
        const completed = !item.completed
        const next: AppData = {
          ...current,
          followUps: current.followUps.map((followUp) =>
            followUp.id === id
              ? { ...followUp, completed, completedAt: completed ? new Date().toISOString() : undefined }
              : followUp,
          ),
        }
        return addActivity(
          next,
          'followup',
          completed ? `Follow-up completed: ${item.title}.` : `Follow-up reopened: ${item.title}.`,
          item.customerId,
        )
      })
    }

    const deleteFollowUp: StoreValue['deleteFollowUp'] = (id) => {
      setData((current) => ({ ...current, followUps: current.followUps.filter((item) => item.id !== id) }))
    }

    const resetDemo = () => setData(createSeedData())

    return {
      ...data,
      addCustomer,
      updateCustomer,
      deleteCustomer,
      addQuote,
      updateQuote,
      deleteQuote,
      addFollowUp,
      updateFollowUp,
      toggleFollowUp,
      deleteFollowUp,
      resetDemo,
    }
  }, [data])

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore(): StoreValue {
  const context = useContext(StoreContext)
  if (!context) throw new Error('useStore must be used inside StoreProvider')
  return context
}

export function getMetrics(data: Pick<AppData, 'customers' | 'quotes' | 'followUps'>) {
  const liveQuotes = data.quotes.filter((quote) => quote.status !== 'Draft')
  const pendingQuotes = data.quotes.filter((quote) => quote.status === 'Pending')
  const followedUp = data.quotes.filter((quote) => quote.status === 'Followed up')
  const accepted = data.quotes.filter((quote) => quote.status === 'Accepted')
  const declined = data.quotes.filter((quote) => quote.status === 'Declined')
  const openFollowUps = data.followUps.filter((item) => !item.completed)
  const dueFollowUps = openFollowUps.filter((item) => item.dueDate <= todayISO())
  const quotedValue = liveQuotes.reduce((sum, quote) => sum + quote.amount, 0)
  const potentialValue = [...pendingQuotes, ...followedUp].reduce((sum, quote) => sum + quote.amount, 0)
  const acceptedValue = accepted.reduce((sum, quote) => sum + quote.amount, 0)
  return {
    totalEnquiries: data.customers.length,
    quotesSent: liveQuotes.length,
    pendingCount: pendingQuotes.length,
    followedUpCount: followedUp.length,
    acceptedCount: accepted.length,
    declinedCount: declined.length,
    dueFollowUpCount: dueFollowUps.length,
    openFollowUpCount: openFollowUps.length,
    quotedValue,
    potentialValue,
    acceptedValue,
    pendingValue: pendingQuotes.reduce((sum, quote) => sum + quote.amount, 0),
    followedUpValue: followedUp.reduce((sum, quote) => sum + quote.amount, 0),
    declinedValue: declined.reduce((sum, quote) => sum + quote.amount, 0),
    winRate: accepted.length + declined.length > 0 ? Math.round((accepted.length / (accepted.length + declined.length)) * 100) : 0,
  }
}
