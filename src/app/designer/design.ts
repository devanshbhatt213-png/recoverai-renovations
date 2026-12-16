import { cad } from '../lib/format'

export type Storeys = 1 | 2
export type RoofStyle = 'gable' | 'hip' | 'flat'
export type SidingId = 'charcoal' | 'bone' | 'sage' | 'cedar' | 'navy' | 'white'
export type RoofColorId = 'graphite' | 'charcoal' | 'cedar' | 'slate'
export type WindowStyle = 'classic' | 'modern'
export type DoorColorId = 'walnut' | 'blue' | 'black' | 'cranberry'
export type LandscapeId = 'lawn' | 'native' | 'none'
export type AdditionKey = 'extension' | 'garage' | 'porch' | 'deck' | 'pool' | 'solar'

export type DesignPart =
  | 'storeys'
  | 'roof'
  | 'siding'
  | 'roofColor'
  | 'windows'
  | 'door'
  | 'extension'
  | 'garage'
  | 'porch'
  | 'deck'
  | 'pool'
  | 'solar'
  | 'landscape'

export interface DesignState {
  storeys: Storeys
  roof: RoofStyle
  siding: SidingId
  roofColor: RoofColorId
  windows: WindowStyle
  doorColor: DoorColorId
  landscape: LandscapeId
  extension: boolean
  garage: boolean
  porch: boolean
  deck: boolean
  pool: boolean
  solar: boolean
}

export interface SwatchOption<T extends string> {
  id: T
  label: string
  hex: string
  trim: string
  price: number
}

export const STORAGE_KEY = 'recoverai.designer.v1'

export const DEFAULT_DESIGN: DesignState = {
  storeys: 2,
  roof: 'gable',
  siding: 'charcoal',
  roofColor: 'graphite',
  windows: 'classic',
  doorColor: 'walnut',
  landscape: 'lawn',
  extension: true,
  garage: false,
  porch: true,
  deck: false,
  pool: false,
  solar: false,
}

export const SIDINGS: SwatchOption<SidingId>[] = [
  { id: 'charcoal', label: 'Charcoal', hex: '#454B52', trim: '#20242A', price: 0 },
  { id: 'bone', label: 'Bone', hex: '#D6CEC0', trim: '#2B2D30', price: 0 },
  { id: 'sage', label: 'Sage', hex: '#7F8F7C', trim: '#29302A', price: 0 },
  { id: 'cedar', label: 'Cedar', hex: '#A66E45', trim: '#3B2B1E', price: 12000 },
  { id: 'navy', label: 'Navy', hex: '#2A3B56', trim: '#141C2A', price: 0 },
  { id: 'white', label: 'White', hex: '#E7E2D8', trim: '#2A2D31', price: 0 },
]

export const ROOF_COLORS: SwatchOption<RoofColorId>[] = [
  { id: 'graphite', label: 'Graphite', hex: '#22262E', trim: '#181B21', price: 0 },
  { id: 'charcoal', label: 'Charcoal', hex: '#34363B', trim: '#1B1D21', price: 0 },
  { id: 'cedar', label: 'Cedar shake', hex: '#8C5D3F', trim: '#3D2A1D', price: 0 },
  { id: 'slate', label: 'Slate blue', hex: '#3A506A', trim: '#1D2A3A', price: 0 },
]

export const DOOR_COLORS: SwatchOption<DoorColorId>[] = [
  { id: 'walnut', label: 'Walnut', hex: '#6E4A2E', trim: '#2D1E13', price: 0 },
  { id: 'blue', label: 'Marine blue', hex: '#2F5E8C', trim: '#173049', price: 0 },
  { id: 'black', label: 'Black', hex: '#1D1F24', trim: '#0D0E11', price: 0 },
  { id: 'cranberry', label: 'Cranberry', hex: '#8E2F3A', trim: '#43161C', price: 0 },
]

export const ROOF_STYLES: { id: RoofStyle; label: string; price: number }[] = [
  { id: 'gable', label: 'Gable', price: 0 },
  { id: 'hip', label: 'Hip', price: 9500 },
  { id: 'flat', label: 'Flat', price: 4000 },
]

export const WINDOW_STYLES: { id: WindowStyle; label: string; price: number }[] = [
  { id: 'classic', label: 'Classic', price: 0 },
  { id: 'modern', label: 'Modern', price: 6500 },
]

export const LANDSCAPES: { id: LandscapeId; label: string; price: number }[] = [
  { id: 'lawn', label: 'Lawn', price: 0 },
  { id: 'native', label: 'Native garden', price: 7500 },
  { id: 'none', label: 'Hardscape', price: 0 },
]

export interface AdditionOption {
  key: AdditionKey
  label: string
  short: string
  description: string
  price: number
}

export const ADDITIONS: AdditionOption[] = [
  {
    key: 'extension',
    label: 'Rear extension',
    short: 'Rear extension',
    description: '420 sq ft wing with a sliding glass wall.',
    price: 78000,
  },
  {
    key: 'garage',
    label: 'Double garage',
    short: 'Double garage',
    description: 'Attached two-car garage with a wide door.',
    price: 42000,
  },
  {
    key: 'porch',
    label: 'Covered porch',
    short: 'Covered porch',
    description: 'Timber posts and a roof over the front door.',
    price: 18500,
  },
  {
    key: 'deck',
    label: 'Rear deck',
    short: 'Rear deck',
    description: 'Cedar deck with railings for the back garden.',
    price: 16000,
  },
  {
    key: 'pool',
    label: 'Plunge pool',
    short: 'Plunge pool',
    description: 'Salt-water pool with a concrete surround.',
    price: 38000,
  },
  {
    key: 'solar',
    label: 'Solar array',
    short: 'Solar array',
    description: 'Roof-mounted panels tied to the main panel.',
    price: 14500,
  },
]

export const ADDITION_LABELS: Record<AdditionKey, string> = {
  extension: 'Rear extension',
  garage: 'Double garage',
  porch: 'Covered porch',
  deck: 'Rear deck',
  pool: 'Plunge pool',
  solar: 'Solar array',
}

const BASE_PRICE = 248000
const SECOND_STOREY_PRICE = 145000

export function findSiding(id: SidingId) {
  return SIDINGS.find((item) => item.id === id) ?? SIDINGS[0]
}

export function findRoofColor(id: RoofColorId) {
  return ROOF_COLORS.find((item) => item.id === id) ?? ROOF_COLORS[0]
}

export function findDoorColor(id: DoorColorId) {
  return DOOR_COLORS.find((item) => item.id === id) ?? DOOR_COLORS[0]
}

export function roofStyleOption(id: RoofStyle) {
  return ROOF_STYLES.find((item) => item.id === id) ?? ROOF_STYLES[0]
}

export function windowStyleOption(id: WindowStyle) {
  return WINDOW_STYLES.find((item) => item.id === id) ?? WINDOW_STYLES[0]
}

export function landscapeOption(id: LandscapeId) {
  return LANDSCAPES.find((item) => item.id === id) ?? LANDSCAPES[0]
}

export interface BudgetLine {
  label: string
  value: number
}

export interface Budget {
  total: number
  area: number
  weeks: number
  lines: BudgetLine[]
}

export function buildBudget(design: DesignState): Budget {
  const lines: BudgetLine[] = [
    { label: design.storeys === 2 ? 'Base home with second storey' : 'Base home, one storey', value: BASE_PRICE + (design.storeys === 2 ? SECOND_STOREY_PRICE : 0) },
  ]

  ADDITIONS.forEach((option) => {
    if (design[option.key]) lines.push({ label: option.label, value: option.price })
  })

  const roof = roofStyleOption(design.roof)
  if (roof.price > 0) lines.push({ label: `${roof.label} roof`, value: roof.price })

  const siding = findSiding(design.siding)
  if (siding.price > 0) lines.push({ label: `${siding.label} siding`, value: siding.price })

  const windows = windowStyleOption(design.windows)
  if (windows.price > 0) lines.push({ label: 'Modern window package', value: windows.price })

  const landscape = landscapeOption(design.landscape)
  if (landscape.price > 0) lines.push({ label: landscape.label, value: landscape.price })

  const total = lines.reduce((sum, line) => sum + line.value, 0)
  const area = 1280 + (design.storeys === 2 ? 1280 : 0) + (design.extension ? 420 : 0) + (design.garage ? 480 : 0)
  const weeks =
    14 +
    (design.storeys === 2 ? 6 : 0) +
    (design.extension ? 4 : 0) +
    (design.garage ? 3 : 0) +
    (design.porch ? 1 : 0) +
    (design.deck ? 1 : 0) +
    (design.pool ? 3 : 0) +
    (design.solar ? 1 : 0) +
    (design.roof === 'hip' ? 1 : 0)

  return { total, area, weeks, lines }
}

export function formatDesignSummary(design: DesignState): string {
  const budget = buildBudget(design)
  const lines = budget.lines.map((line) => `- ${line.label}: ${cad(line.value)}`).join('\n')
  return [
    'RecoverAI Renovations · 3D Home Designer',
    `Home: ${design.storeys === 2 ? 'Two storeys' : 'One storey'}, ${roofStyleOption(design.roof).label.toLowerCase()} roof, ${findSiding(design.siding).label.toLowerCase()} siding`,
    `Area: ${budget.area.toLocaleString('en-CA')} sq ft`,
    `Timeline: about ${budget.weeks} weeks`,
    '',
    'Indicative budget',
    lines,
    `Total: ${cad(budget.total)} CAD`,
    '',
    'Prices are in Canadian dollars. Taxes and site work are extra.',
    'Estimate only. Confirm with an Oakline Renovations site visit.',
  ].join('\n')
}

function nextIn<T extends string>(items: { id: T }[], current: T): T {
  const index = items.findIndex((item) => item.id === current)
  return items[(index + 1) % items.length].id
}

export function cyclePart(design: DesignState, part: DesignPart): DesignState {
  switch (part) {
    case 'storeys':
      return { ...design, storeys: design.storeys === 1 ? 2 : 1 }
    case 'roof':
      return { ...design, roof: nextIn(ROOF_STYLES, design.roof) }
    case 'siding':
      return { ...design, siding: nextIn(SIDINGS, design.siding) }
    case 'roofColor':
      return { ...design, roofColor: nextIn(ROOF_COLORS, design.roofColor) }
    case 'windows':
      return { ...design, windows: design.windows === 'classic' ? 'modern' : 'classic' }
    case 'door':
      return { ...design, doorColor: nextIn(DOOR_COLORS, design.doorColor) }
    case 'landscape':
      return { ...design, landscape: nextIn(LANDSCAPES, design.landscape) }
    case 'extension':
      return { ...design, extension: !design.extension }
    case 'garage':
      return { ...design, garage: !design.garage }
    case 'porch':
      return { ...design, porch: !design.porch }
    case 'deck':
      return { ...design, deck: !design.deck }
    case 'pool':
      return { ...design, pool: !design.pool }
    case 'solar':
      return { ...design, solar: !design.solar }
  }
}

export function partChangeMessage(design: DesignState, part: DesignPart): string {
  switch (part) {
    case 'storeys':
      return design.storeys === 2 ? 'Home changed to two storeys' : 'Home changed to one storey'
    case 'roof':
      return `Roof changed to ${roofStyleOption(design.roof).label.toLowerCase()}`
    case 'siding':
      return `Siding changed to ${findSiding(design.siding).label.toLowerCase()}`
    case 'roofColor':
      return `Roof colour changed to ${findRoofColor(design.roofColor).label.toLowerCase()}`
    case 'windows':
      return `Windows changed to ${windowStyleOption(design.windows).label.toLowerCase()}`
    case 'door':
      return `Front door changed to ${findDoorColor(design.doorColor).label.toLowerCase()}`
    case 'landscape':
      return `Landscaping changed to ${landscapeOption(design.landscape).label.toLowerCase()}`
    case 'extension':
      return design.extension ? 'Rear extension added' : 'Rear extension removed'
    case 'garage':
      return design.garage ? 'Double garage added' : 'Double garage removed'
    case 'porch':
      return design.porch ? 'Covered porch added' : 'Covered porch removed'
    case 'deck':
      return design.deck ? 'Rear deck added' : 'Rear deck removed'
    case 'pool':
      return design.pool ? 'Plunge pool added' : 'Plunge pool removed'
    case 'solar':
      return design.solar ? 'Solar array added' : 'Solar array removed'
  }
}

function pick<T extends string>(value: unknown, options: { id: T }[], fallback: T): T {
  return typeof value === 'string' && options.some((item) => item.id === value) ? (value as T) : fallback
}

function pickBool(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback
}

export function loadDesign(): DesignState {
  if (typeof window === 'undefined') return DEFAULT_DESIGN
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULT_DESIGN
    const saved = JSON.parse(raw) as Partial<DesignState>
    return {
      storeys: saved.storeys === 1 || saved.storeys === 2 ? saved.storeys : DEFAULT_DESIGN.storeys,
      roof: pick(saved.roof, ROOF_STYLES, DEFAULT_DESIGN.roof),
      siding: pick(saved.siding, SIDINGS, DEFAULT_DESIGN.siding),
      roofColor: pick(saved.roofColor, ROOF_COLORS, DEFAULT_DESIGN.roofColor),
      windows: pick(saved.windows, WINDOW_STYLES, DEFAULT_DESIGN.windows),
      doorColor: pick(saved.doorColor, DOOR_COLORS, DEFAULT_DESIGN.doorColor),
      landscape: pick(saved.landscape, LANDSCAPES, DEFAULT_DESIGN.landscape),
      extension: pickBool(saved.extension, DEFAULT_DESIGN.extension),
      garage: pickBool(saved.garage, DEFAULT_DESIGN.garage),
      porch: pickBool(saved.porch, DEFAULT_DESIGN.porch),
      deck: pickBool(saved.deck, DEFAULT_DESIGN.deck),
      pool: pickBool(saved.pool, DEFAULT_DESIGN.pool),
      solar: pickBool(saved.solar, DEFAULT_DESIGN.solar),
    }
  } catch {
    return DEFAULT_DESIGN
  }
}

export function saveDesign(design: DesignState): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(design))
  } catch {
    // Storage can be blocked or full. The designer still works without it.
  }
}
