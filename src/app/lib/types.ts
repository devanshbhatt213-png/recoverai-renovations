export const PROJECT_TYPES = ['Kitchen', 'Bathroom', 'Loft', 'Extension', 'Full renovation', 'Other'] as const
export type ProjectType = (typeof PROJECT_TYPES)[number]

export const CUSTOMER_STAGES = ['New enquiry', 'Consultation', 'Quote sent', 'Follow-up', 'Won', 'Lost'] as const
export type CustomerStage = (typeof CUSTOMER_STAGES)[number]

export const LEAD_SOURCES = ['Referral', 'Instagram', 'Google', 'Repeat client', 'Walk-in', 'Other'] as const
export type LeadSource = (typeof LEAD_SOURCES)[number]

export const QUOTE_STATUSES = ['Draft', 'Pending', 'Followed up', 'Accepted', 'Declined'] as const
export type QuoteStatus = (typeof QUOTE_STATUSES)[number]

export const CHANNELS = ['Email', 'Phone', 'WhatsApp'] as const
export type Channel = (typeof CHANNELS)[number]

export interface Customer {
  id: string
  name: string
  email: string
  phone: string
  address: string
  projectType: ProjectType
  projectTitle: string
  budget: number
  stage: CustomerStage
  source: LeadSource
  notes: string
  createdAt: string
}

export interface Quote {
  id: string
  reference: string
  customerId: string
  title: string
  scope: string
  amount: number
  status: QuoteStatus
  sentDate: string
  validUntil: string
  respondedAt?: string
  responseNote?: string
  createdAt: string
}

export interface FollowUp {
  id: string
  customerId: string
  quoteId?: string
  title: string
  channel: Channel
  dueDate: string
  note: string
  completed: boolean
  completedAt?: string
}

export type ActivityKind = 'quote' | 'customer' | 'followup' | 'won' | 'note'

export interface Activity {
  id: string
  kind: ActivityKind
  text: string
  at: string
  customerId?: string
}

export interface AppData {
  customers: Customer[]
  quotes: Quote[]
  followUps: FollowUp[]
  activities: Activity[]
}

export type CustomerInput = Omit<Customer, 'id' | 'createdAt'>
export type QuoteInput = Omit<Quote, 'id' | 'createdAt' | 'reference'> & { reference?: string }
export type FollowUpInput = Omit<FollowUp, 'id' | 'completed' | 'completedAt'>
