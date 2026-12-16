import { ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router'

import { Logo } from '../components/Logo'
import { Magnetic, Reveal, scrollToSection } from './motion'

export function FinalCta() {
  return (
    <section className="final-cta" aria-labelledby="final-title">
      <div className="final-cta-grid" aria-hidden="true" />
      <div className="final-glow" aria-hidden="true" />
      <div className="container final-inner">
        <Reveal>
          <p className="section-kicker section-kicker-blue">
            <span>06</span>
            Your next move
          </p>
        </Reveal>
        <Reveal delay={0.05}>
          <h2 className="final-title" id="final-title">
            Send the quote.
            <br />
            Then let RecoverAI do the asking.
          </h2>
        </Reveal>
        <Reveal delay={0.1}>
          <div className="final-actions">
            <Magnetic>
              <Link to="/app" className="btn btn-primary btn-xl">
                Start Free
              </Link>
            </Magnetic>
            <span>Free to try. No card. Set up in four minutes.</span>
          </div>
        </Reveal>
      </div>
      <div className="final-mark" aria-hidden="true">
        R
      </div>
    </section>
  )
}

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container site-footer-top">
        <div className="footer-brand">
          <Logo />
          <p>Quote recovery for Canadian renovation contractors. Built in Toronto for the people who actually swing the hammers.</p>
        </div>
        <nav className="footer-nav" aria-label="Footer navigation">
          <div>
            <span>Platform</span>
            <button type="button" onClick={() => scrollToSection('product')}>
              Product tour
            </button>
            <button type="button" onClick={() => scrollToSection('features')}>
              Follow-up blueprint
            </button>
            <button type="button" onClick={() => scrollToSection('visualiser')}>
              Project visualiser
            </button>
            <Link to="/designer">
              3D home designer
              <ArrowUpRight size={13} />
            </Link>
          </div>
          <div>
            <span>Workspace</span>
            <Link to="/app">Overview</Link>
            <Link to="/app">Customers</Link>
            <Link to="/app">Quotations</Link>
            <Link to="/app">Follow-ups</Link>
            <Link to="/app">Messages</Link>
          </div>
          <div>
            <span>More</span>
            <button type="button" onClick={() => scrollToSection('pricing')}>
              Pricing
            </button>
            <Link to="/app">
              Open workspace
              <ArrowUpRight size={13} />
            </Link>
          </div>
        </nav>
      </div>
      <div className="container site-footer-bottom">
        <span>© 2026 RecoverAI Renovations</span>
        <span>Working prototype. Demo data stays in this browser.</span>
      </div>
    </footer>
  )
}
