import { Check } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'

import { cad } from '../lib/format'
import { Magnetic, Reveal } from './motion'

const PLANS = [
  {
    id: 'contractor',
    forWho: 'For a one-van outfit',
    name: 'Contractor',
    description: 'Everything you need to stop losing quotes in your phone notes.',
    monthly: 49,
    yearly: 39,
    features: [
      '1 user',
      '150 open enquiries',
      'Unlimited quotations',
      'Follow-up reminders and cadence',
      'Kitchen, bathroom and general templates',
      'Customer records with project notes',
      'Data stored in this browser',
    ],
    cta: 'Start free',
    featured: true,
  },
  {
    id: 'studio',
    forWho: 'For a small team',
    name: 'Studio',
    description: 'One shared pipeline for the office, the site manager and the person who runs the schedule.',
    monthly: 109,
    yearly: 87,
    features: [
      'Up to 6 users',
      'Unlimited enquiries and quotes',
      'Shared templates and follow-up cadence',
      'Pipeline and revenue reports',
      'Priority onboarding',
      'Everything in Contractor',
    ],
    cta: 'Start free',
    featured: false,
  },
]

export function Pricing() {
  const [yearly, setYearly] = useState(false)

  return (
    <section className="pricing-section" id="pricing" aria-labelledby="pricing-title">
      <div className="container pricing-inner">
        <div className="pricing-head">
          <div>
            <Reveal>
              <p className="section-kicker section-kicker-ink">
                <span>05</span>
                Pricing
              </p>
            </Reveal>
            <Reveal delay={0.05}>
              <h2 className="display-lg" id="pricing-title">
                One recovered kitchen covers the year.
              </h2>
            </Reveal>
          </div>
          <Reveal delay={0.1}>
            <div className="pricing-head-side">
              <p>Start with the demo data. Move your own enquiries in when you are ready. Leave with all of it whenever you like.</p>
              <div className="pricing-toggle" role="group" aria-label="Billing period">
                <button type="button" aria-pressed={!yearly} onClick={() => setYearly(false)}>
                  Monthly
                </button>
                <button type="button" aria-pressed={yearly} onClick={() => setYearly(true)}>
                  Yearly
                  <em>Save 20%</em>
                </button>
              </div>
            </div>
          </Reveal>
        </div>

        <div className="pricing-plans">
          {PLANS.map((plan, index) => {
            const price = yearly ? plan.yearly : plan.monthly
            return (
              <Reveal key={plan.id} delay={index * 0.08} className={`plan ${plan.featured ? 'plan-featured' : ''}`}>
                <p className="plan-for">{plan.forWho}</p>
                <div className="plan-title-row">
                  <h3>{plan.name}</h3>
                  <span>{yearly ? 'Yearly billing' : 'Monthly billing'}</span>
                </div>
                <p className="plan-desc">{plan.description}</p>
                <div className="plan-price">
                  <span className="plan-currency">$</span>
                  <strong>{price}</strong>
                  <span className="plan-per">per month</span>
                </div>
                <p className="plan-billing">
                  {yearly ? `Billed yearly at ${cad(price * 12)}. Two months on us.` : 'Billed monthly. Cancel any time.'}
                </p>

                <ul className="plan-features">
                  {plan.features.map((feature) => (
                    <li key={feature}>
                      <Check size={15} strokeWidth={2.2} />
                      {feature}
                    </li>
                  ))}
                </ul>

                <Magnetic>
                  <Link to="/app" className={`btn btn-lg ${plan.featured ? 'btn-ink' : 'btn-outline-ink'}`}>
                    {plan.cta}
                  </Link>
                </Magnetic>
                <p className="plan-fine">14-day trial. No card needed.</p>
              </Reveal>
            )
          })}
        </div>

        <div className="pricing-note">
          <span>Prices in Canadian dollars. Tax extra.</span>
          <span>Built for Canadian renovation contractors. Quotes, reminders and templates all use Canadian dollars and plain English.</span>
        </div>
      </div>
    </section>
  )
}
