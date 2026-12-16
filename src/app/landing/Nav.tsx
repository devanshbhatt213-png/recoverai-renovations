import { AnimatePresence, motion } from 'motion/react'
import { ArrowUpRight, Menu, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'

import { Logo } from '../components/Logo'
import { scrollToSection } from './motion'

const SECTION_LINKS = [
  { id: 'product', label: 'Product' },
  { id: 'features', label: 'Features' },
  { id: 'pricing', label: 'Pricing' },
]

export function Nav() {
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 28)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (!open) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    const onResize = () => {
      if (window.innerWidth > 900) setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('resize', onResize)
    return () => {
      document.body.style.overflow = previous
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('resize', onResize)
    }
  }, [open])

  const go = (id: string) => {
    setOpen(false)
    window.setTimeout(() => scrollToSection(id), open ? 60 : 0)
  }

  return (
    <>
      <header className={`site-nav ${scrolled || open ? 'is-solid' : ''}`}>
        <div className="site-nav-inner">
          <Link to="/" className="site-nav-brand" aria-label="RecoverAI Renovations, home" onClick={() => setOpen(false)}>
            <Logo />
          </Link>

          <nav className="site-nav-links" aria-label="Main navigation">
            {SECTION_LINKS.map((link) => (
              <button key={link.id} type="button" className="nav-link" onClick={() => go(link.id)}>
                {link.label}
              </button>
            ))}
            <Link to="/designer" className="nav-link nav-link-new">
              3D Designer
              <span>New</span>
            </Link>
          </nav>

          <div className="site-nav-actions">
            <Link to="/app" className="nav-login">
              Log in
            </Link>
            <Link to="/app" className="btn btn-nav">
              Get Started
              <ArrowUpRight size={15} strokeWidth={2} />
            </Link>
          </div>

          <button
            type="button"
            className="nav-toggle"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </header>

      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-menu"
            className="mobile-menu"
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
          >
            <nav aria-label="Mobile navigation">
              {SECTION_LINKS.map((link, index) => (
                <button
                  key={link.id}
                  type="button"
                  className="mobile-menu-link"
                  onClick={() => go(link.id)}
                  style={{ transitionDelay: `${index * 35}ms` }}
                >
                  <span>{link.label}</span>
                  <span className="mobile-menu-index">0{index + 1}</span>
                </button>
              ))}
              <Link to="/designer" className="mobile-menu-link" onClick={() => setOpen(false)}>
                <span>3D Designer</span>
                <span className="mobile-menu-index">04</span>
              </Link>
              <Link to="/app" className="mobile-menu-link" onClick={() => setOpen(false)}>
                <span>Log in</span>
                <span className="mobile-menu-index">05</span>
              </Link>
            </nav>
            <Link to="/app" className="btn btn-primary btn-lg mobile-menu-cta" onClick={() => setOpen(false)}>
              Get Started
              <ArrowUpRight size={17} />
            </Link>
            <p className="mobile-menu-note">Free to try. Your data stays in this browser.</p>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
