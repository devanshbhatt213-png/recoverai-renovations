export type TemplateId = 'kitchen' | 'bathroom' | 'general' | 'unanswered'

export interface MessageTemplate {
  id: TemplateId
  name: string
  blurb: string
  subject: string
  body: string
}

export const TEMPLATES: MessageTemplate[] = [
  {
    id: 'kitchen',
    name: 'Kitchen quote follow-up',
    blurb: 'A warm check-in after sending a kitchen quotation.',
    subject: 'Your kitchen quotation, {{reference}}',
    body: `Hi {{firstName}},

Thank you for asking {{company}} to price the {{project}}. Quotation {{reference}} comes to {{amount}} and sets out the full scope, including the cabinets, countertops and finish allowances we discussed on site.

I know a kitchen is a big decision. If anything in the breakdown needs explaining, reply to this email or call me. I would rather talk it through than have you guess at a line item.

The quote is valid until {{validUntil}}. If you are happy to go ahead, reply with a yes and I will send the deposit details and hold your start date.

Best,
{{sender}}
{{company}}`,
  },
  {
    id: 'bathroom',
    name: 'Bathroom quote follow-up',
    blurb: 'Reassure the customer on waterproofing, timing and choices.',
    subject: 'Your bathroom quotation, {{reference}}',
    body: `Hi {{firstName}},

Thanks for inviting {{company}} to quote for the {{project}}. Your quotation {{reference}} is attached and comes to {{amount}}.

A bathroom has a lot of moving parts, so here is what the price covers: stripping out, rough-in plumbing and electrical, waterproofing, tiling, fixtures, and the install. The tile allowance is included, and I can price any upgrade before you commit.

The quote is valid until {{validUntil}}. If you would like to change the shower, the tiles or the finish, tell me what you have in mind and I will send a revised figure within two business days.

If you are ready to book, reply to this email and I will confirm the start date.

Best,
{{sender}}
{{company}}`,
  },
  {
    id: 'general',
    name: 'General enquiry reply',
    blurb: 'A clear first reply that moves a new enquiry forward.',
    subject: 'Your {{project}} enquiry',
    body: `Hi {{firstName}},

Thanks for thinking of {{company}} about the {{project}}. I have your details and I would like to understand the space before I suggest next steps.

Could you send over any plans, photos or inspiration you already have? If you do not have drawings, that is fine. A few photos of the room and the adjoining spaces help me prepare properly.

I will come back to you within one working day to arrange a visit. After that, you will get a written quotation with a clear scope and a start window, not a rough number on a napkin.

Speak soon,
{{sender}}
{{company}}`,
  },
  {
    id: 'unanswered',
    name: 'Unanswered quote nudge',
    blurb: 'A short, direct follow-up that asks for a clear answer.',
    subject: 'Still thinking about {{reference}}?',
    body: `Hi {{firstName}},

I wanted to check that quotation {{reference}} for the {{project}} reached you. It is still open at {{amount}}.

If the scope, the timing or the price needs another look, tell me what would make it work and I will give you a straight answer. If you have decided to go another way, that is useful to know too.

Either way, a quick reply helps me plan the schedule. The quote is valid until {{validUntil}}.

Best,
{{sender}}
{{company}}`,
  },
]

export interface TemplateContext {
  firstName: string
  project: string
  reference: string
  amount: string
  validUntil: string
  sender: string
  company: string
}

export function fillTemplate(template: string, context: TemplateContext): string {
  return template.replace(/\{\{(\w+)\}\}/g, (match, key: string) => {
    const value = context[key as keyof TemplateContext]
    return value ?? match
  })
}

export function findTemplate(id: TemplateId): MessageTemplate {
  return TEMPLATES.find((template) => template.id === id) ?? TEMPLATES[0]
}
