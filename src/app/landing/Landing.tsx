import { BlueprintSection } from './BlueprintSection'
import { Hero } from './Hero'
import { LeakSection } from './LeakSection'
import { Nav } from './Nav'
import { scrollToSection } from './motion'
import { Pricing } from './Pricing'
import { ProductDemo } from './ProductDemo'
import { FinalCta, SiteFooter } from './SiteFooter'
import { VisualiserSection } from './VisualiserSection'

export function Landing() {
  return (
    <div className="site">
      <a
        className="skip-link"
        href="#main"
        onClick={(event) => {
          event.preventDefault()
          scrollToSection('main')
        }}
      >
        Skip to content
      </a>
      <Nav />
      <main id="main" tabIndex={-1}>
        <Hero />
        <LeakSection />
        <ProductDemo />
        <BlueprintSection />
        <VisualiserSection />
        <Pricing />
        <FinalCta />
      </main>
      <SiteFooter />
    </div>
  )
}
