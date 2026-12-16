export function gbp(value: number): string {
  return new Intl.NumberFormat('en-GB', {
    style: 'currency',
    currency: 'GBP',
    maximumFractionDigits: 0,
  }).format(Math.round(Number.isFinite(value) ? value : 0))
}

export function compactGbp(value: number): string {
  if (Math.abs(value) >= 1000) {
    const thousands = value / 1000
    const digits = Math.abs(thousands) >= 100 ? 0 : 1
    return `£${thousands.toFixed(digits).replace(/\.0$/, '')}k`
  }
  return gbp(value)
}

export function toISODate(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function parseISODate(iso: string): Date {
  const [year, month, day] = iso.split('-').map(Number)
  if (!year || !month || !day) return new Date()
  return new Date(year, month - 1, day, 12, 0, 0, 0)
}

export function todayISO(): string {
  return toISODate(new Date())
}

export function addDaysISO(days: number, from: Date = new Date()): string {
  const next = new Date(from.getFullYear(), from.getMonth(), from.getDate(), 12)
  next.setDate(next.getDate() + days)
  return toISODate(next)
}

export function daysFromToday(iso: string): number {
  const target = parseISODate(iso)
  const now = new Date()
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12)
  return Math.round((target.getTime() - start.getTime()) / 86_400_000)
}

export function formatShortDate(iso: string): string {
  if (!iso) return 'Not set'
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' }).format(parseISODate(iso))
}

export function formatLongDate(iso: string): string {
  if (!iso) return 'Not set'
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }).format(parseISODate(iso))
}

export function formatToday(): string {
  return new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date())
}

export function dueLabel(iso: string): string {
  const diff = daysFromToday(iso)
  if (diff === 0) return 'Today'
  if (diff === 1) return 'Tomorrow'
  if (diff === -1) return 'Yesterday'
  if (diff < 0) return `Overdue by ${Math.abs(diff)} days`
  if (diff <= 7) return `In ${diff} days`
  return formatShortDate(iso)
}

export function timeAgo(iso: string): string {
  const then = new Date(iso)
  const seconds = Math.max(0, Math.round((Date.now() - then.getTime()) / 1000))
  if (seconds < 60) return 'just now'
  const minutes = Math.round(seconds / 60)
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours} h ago`
  const days = Math.round(hours / 24)
  if (days === 1) return 'Yesterday'
  if (days < 7) return `${days} days ago`
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' }).format(then)
}

export function initials(name: string): string {
  const parts = name
    .replace(/&/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

export function firstName(name: string): string {
  const cleaned = name.replace(/&/g, ' ').trim()
  return cleaned.split(/\s+/)[0] || 'there'
}

export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
}

export function pct(part: number, whole: number): number {
  if (whole <= 0) return 0
  return Math.round((part / whole) * 100)
}

export function uid(prefix: string): string {
  const random = typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID().slice(0, 8) : Math.random().toString(36).slice(2, 10)
  return `${prefix}-${random}`
}

export function monthKey(iso: string): string {
  return iso.slice(0, 7)
}
