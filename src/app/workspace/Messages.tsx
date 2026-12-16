import { Check, Copy, MessageSquareText, RotateCcw } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'

import { Field, SelectInput, useToast } from '../components/ui'
import { firstName, formatShortDate, gbp } from '../lib/format'
import { useStore } from '../lib/store'
import { TEMPLATES, fillTemplate, findTemplate, type TemplateContext, type TemplateId } from '../lib/templates'

interface MessagesRouteState {
  templateId?: TemplateId
  customerId?: string
  quoteId?: string
  fromReminder?: string
}

function isTemplateId(value: unknown): value is TemplateId {
  return TEMPLATES.some((template) => template.id === value)
}

export function Messages() {
  const store = useStore()
  const toast = useToast()
  const location = useLocation()
  const navigate = useNavigate()
  const { customers, quotes } = store

  const routeState = (location.state as MessagesRouteState | null) ?? null

  const [templateId, setTemplateId] = useState<TemplateId>(() => {
    if (routeState && isTemplateId(routeState.templateId)) return routeState.templateId
    const firstCustomer = customers[0]
    return firstCustomer?.projectType === 'Bathroom' ? 'bathroom' : 'kitchen'
  })
  const [customerId, setCustomerId] = useState<string>(() => {
    if (routeState?.customerId && customers.some((customer) => customer.id === routeState.customerId)) return routeState.customerId
    return customers[0]?.id ?? ''
  })
  const [quoteId, setQuoteId] = useState<string>(() => {
    if (routeState?.quoteId && quotes.some((quote) => quote.id === routeState.quoteId)) return routeState.quoteId
    const initialCustomer = routeState?.customerId ?? customers[0]?.id
    return quotes.find((quote) => quote.customerId === initialCustomer)?.id ?? ''
  })
  const [fromReminder] = useState(routeState?.fromReminder ?? '')
  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('')
  const [copied, setCopied] = useState(false)

  // Clear the one-time hand-off state so a refresh does not reopen the old draft.
  useEffect(() => {
    if (routeState) navigate(location.pathname, { replace: true, state: null })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const template = findTemplate(templateId)
  const customer = customers.find((item) => item.id === customerId)
  const customerQuotes = useMemo(() => quotes.filter((quote) => quote.customerId === customerId), [quotes, customerId])
  const quote = customerQuotes.find((item) => item.id === quoteId)

  const context = useMemo<TemplateContext>(
    () => ({
      firstName: customer ? firstName(customer.name) : 'there',
      project: (quote?.title || customer?.projectTitle || 'renovation').toLowerCase(),
      reference: quote?.reference ?? 'your quotation',
      amount: quote ? gbp(quote.amount) : 'the agreed scope',
      validUntil: quote?.validUntil ? formatShortDate(quote.validUntil) : 'the date on your quote',
      sender: 'Daniel',
      company: 'Oakline Renovations',
    }),
    [customer, quote],
  )

  const regenerate = () => {
    const nextTemplate = findTemplate(templateId)
    setSubject(fillTemplate(nextTemplate.subject, context))
    setBody(fillTemplate(nextTemplate.body, context))
    setCopied(false)
  }

  useEffect(() => {
    const nextTemplate = findTemplate(templateId)
    setSubject(fillTemplate(nextTemplate.subject, context))
    setBody(fillTemplate(nextTemplate.body, context))
    setCopied(false)
  }, [templateId, context])

  const pickTemplate = (id: TemplateId) => {
    setTemplateId(id)
  }

  const changeCustomer = (id: string) => {
    setCustomerId(id)
    setQuoteId(quotes.find((item) => item.customerId === id)?.id ?? '')
  }

  const pickQuote = (id: string) => {
    setQuoteId(id)
    if (!id) return
    const chosen = quotes.find((item) => item.id === id)
    // If the template has no quote tokens, a quote still personalises the subject.
    if (templateId === 'general') setTemplateId('kitchen')
    if (chosen && customer?.projectType === 'Bathroom' && templateId !== 'bathroom') setTemplateId('bathroom')
  }

  const copyMessage = async () => {
    try {
      await navigator.clipboard.writeText(`Subject: ${subject}\n\n${body}`)
      setCopied(true)
      toast('Message copied to clipboard.')
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      toast('Clipboard access is blocked here. Select the text and copy it manually.')
    }
  }

  const wordCount = body.trim() ? body.trim().split(/\s+/).length : 0
  const hasQuote = Boolean(quote)

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="page-eyebrow">Messages</p>
          <h1>Follow-ups that sound like you.</h1>
          <p className="page-sub">Pick a template, attach a customer and a quote, then make it yours. Every message is built in the browser from local templates.</p>
        </div>
      </header>

      {fromReminder && (
        <div className="msg-banner">
          <MessageSquareText size={16} />
          <span>
            Drafting for the reminder: <strong>{fromReminder}</strong>
          </span>
        </div>
      )}

      <div className="msg-layout">
        <aside className="msg-side">
          <div className="msg-side-head">
            <h2>Templates</h2>
            <span>{TEMPLATES.length} ready to use</span>
          </div>
          <div className="msg-templates" role="group" aria-label="Message templates">
            {TEMPLATES.map((item) => {
              const active = item.id === templateId
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`msg-template ${active ? 'is-active' : ''}`}
                  aria-pressed={active}
                  onClick={() => pickTemplate(item.id)}
                >
                  <span className="msg-template-top">
                    <strong>{item.name}</strong>
                    <i aria-hidden="true" />
                  </span>
                  <span className="msg-template-blurb">{item.blurb}</span>
                </button>
              )
            })}
          </div>

          <div className="msg-guide">
            <h3>Before you send</h3>
            <ol>
              <li>Attach the real quote so the amount, reference and expiry date fill in.</li>
              <li>Change one line to match your last conversation. It should read like a note, not a mail merge.</li>
              <li>Log the follow-up on the quote afterwards. That keeps the pipeline honest.</li>
            </ol>
          </div>
        </aside>

        <section className="panel msg-editor" aria-label="Message editor">
          <header className="msg-editor-head">
            <div>
              <span>Draft message</span>
              <h2>{template.name}</h2>
            </div>
            <button type="button" className="btn btn-outline btn-sm" onClick={regenerate}>
              <RotateCcw size={14} />
              Reset to template
            </button>
          </header>

          <div className="msg-context">
            <Field label="Customer" htmlFor="msg-customer">
              {customers.length > 0 ? (
                <SelectInput id="msg-customer" value={customerId} onChange={(event) => changeCustomer(event.target.value)}>
                  {customers.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name} · {item.projectTitle}
                    </option>
                  ))}
                </SelectInput>
              ) : (
                <SelectInput id="msg-customer" value="" disabled>
                  <option value="">No customers yet</option>
                </SelectInput>
              )}
            </Field>
            <Field
              label="Quotation"
              htmlFor="msg-quote"
              hint={customer && customerQuotes.length === 0 ? 'This customer has no quotations yet. The template will use plain wording.' : 'Fills the reference, value and expiry date.'}
            >
              <SelectInput id="msg-quote" value={quoteId} onChange={(event) => pickQuote(event.target.value)} disabled={customerQuotes.length === 0}>
                <option value="">No quotation attached</option>
                {customerQuotes.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.reference} · {gbp(item.amount)} · {item.status}
                  </option>
                ))}
              </SelectInput>
            </Field>
          </div>

          {!hasQuote && templateId !== 'general' && (
            <p className="msg-context-note">
              No quotation is attached, so wording like “your recent quotation” is used instead of a reference and amount. Attach a quote for a sharper message.
            </p>
          )}

          <div className="msg-doc">
            <label className="msg-doc-subject">
              <span>Subject</span>
              <input value={subject} onChange={(event) => setSubject(event.target.value)} aria-label="Message subject" />
            </label>
            <textarea
              className="msg-doc-body"
              value={body}
              onChange={(event) => setBody(event.target.value)}
              aria-label="Message body"
              rows={18}
              spellCheck
            />
          </div>

          <footer className="msg-editor-foot">
            <span className="msg-meta">
              {body.length} characters · {wordCount} {wordCount === 1 ? 'word' : 'words'} · Signed as Daniel at Oakline Renovations
            </span>
            <button type="button" className="btn btn-primary" onClick={copyMessage}>
              {copied ? <Check size={15} /> : <Copy size={15} />}
              {copied ? 'Copied' : 'Copy message'}
            </button>
          </footer>
        </section>
      </div>

      <p className="page-footnote">Templates run locally in this browser. No AI API, no message credits, no data sent anywhere.</p>
    </div>
  )
}
