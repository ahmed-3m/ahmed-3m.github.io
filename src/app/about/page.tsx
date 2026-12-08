import type { Metadata } from 'next'
import About from '@/components/About'
import Experience from '@/components/Experience'
import Footer from '@/components/Footer'
import Header from '@/components/Header'
import { BreadcrumbSchema, ProfilePageSchema } from '@/components/JsonLd'
import PortfolioPageTitle from '@/components/PortfolioPageTitle'
import AdditionalProjects from '@/components/Projects'
import { PAGE_LAST_MODIFIED } from '@/lib/content-dates'
import { ogImage } from '@/lib/seo'

const description = 'Ahmed Mohammed holds an M.Sc. in Artificial Intelligence and a B.Sc. in Mechatronics Engineering. Explore his education and work in industrial computer vision.'

export const metadata: Metadata = {
  title: 'About',
  description,
  alternates: { canonical: 'https://ahmed-3m.github.io/about/' },
  openGraph: {
    title: 'About | Ahmed Mohammed',
    description,
    type: 'website',
    url: 'https://ahmed-3m.github.io/about/',
    images: ogImage('Ahmed Mohammed - AI/ML Engineer'),
  },
  twitter: {
    card: 'summary_large_image',
    title: 'About | Ahmed Mohammed',
    description,
    images: ['/og-image.png'],
  },
}

export default function AboutPage() {
  return (
    <>
      <ProfilePageSchema dateModified={`${PAGE_LAST_MODIFIED.about}T00:00:00Z`} />
      <BreadcrumbSchema
        items={[
          { name: 'Home', url: 'https://ahmed-3m.github.io/' },
          { name: 'About', url: 'https://ahmed-3m.github.io/about/' },
        ]}
      />
      <Header />
      <main id="main" tabIndex={-1} className="portfolio-detail">
        <PortfolioPageTitle page="about" />
        <About />
        <Experience />
        <AdditionalProjects />
      </main>
      <Footer />
    </>
  )
}
