export interface Hotspot {
  id: 'enquiry' | 'quote' | 'followup' | 'won'
  step: string
  label: string
  title: string
  body: string
  metric: string
  chip: string
  cardLabel: string
  cardValue: string
  anchor: [number, number, number]
}

// Anchors live in the house model's own coordinate space. The scene projects
// them to screen pixels every frame, so labels stay glued to the model while
// it rotates.
export const HOTSPOTS: Hotspot[] = [
  {
    id: 'enquiry',
    step: '01',
    label: 'Enquiry',
    title: 'The enquiry lands',
    body: 'Sofia’s side-return note goes on one record: project, budget, source and next step. No notebook, no screenshot lost in your camera roll.',
    metric: 'Day 0 · Two minutes to log',
    chip: 'New enquiry',
    cardLabel: 'New enquiry',
    cardValue: 'Side extension & laundry',
    anchor: [-1.8, 3.46, 1.75],
  },
  {
    id: 'quote',
    step: '02',
    label: 'Quote sent',
    title: 'The quote leaves with a date',
    body: 'Q-1048 goes out at $42,500 with a clear scope, a valid-until date and the first follow-up already attached.',
    metric: 'Day 0 · Valid for 14 days',
    chip: 'Q-1048 · $42,500',
    cardLabel: 'Quote sent',
    cardValue: '$42,500',
    anchor: [-0.95, 1.75, 1.82],
  },
  {
    id: 'followup',
    step: '03',
    label: 'Follow-up',
    title: 'Silence gets a next step',
    body: 'Day two, day five, day twelve. Each nudge gives the customer a reason to reply, and the message is written before you sit down.',
    metric: 'Day 5 · Second follow-up due',
    chip: 'Follow-up due today',
    cardLabel: 'Follow-up',
    cardValue: 'Whitfield · Today',
    anchor: [2.5, 2.42, 3.1],
  },
  {
    id: 'won',
    step: '04',
    label: 'Accepted',
    title: 'A yes, or a clear no',
    body: 'Grace replies yes to Q-1040. The quote closes, the deposit note goes out, and the schedule fills itself.',
    metric: 'Day 12 · $27,800 won',
    chip: 'Accepted · Won',
    cardLabel: 'Accepted',
    cardValue: '$27,800',
    anchor: [-0.2, 0.42, 3.2],
  },
]
