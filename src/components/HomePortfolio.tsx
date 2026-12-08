'use client'

import { useEffect } from 'react'
import Header from '@/components/Header'
import Hero from '@/components/Hero'
import { FullProjects } from '@/components/Projects'
import About from '@/components/About'
import Experience from '@/components/Experience'
import Research from '@/components/Research'
import Evidence from '@/components/Evidence'
import Writing from '@/components/Writing'
import News from '@/components/News'
import PortfolioAbstract from '@/components/PortfolioAbstract'
import Contact from '@/components/Contact'
import Footer from '@/components/Footer'
import { usePortfolioView } from '@/lib/portfolio-view'

export default function HomePortfolio() {
  const { view, setView } = usePortfolioView()

  useEffect(() => {
    if (view !== 'full') return

    // The exported page starts in concise mode. Resolve the fragment again once the full sections exist.
    const sectionId = window.location.hash.slice(1)
    if (!sectionId) return
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'instant' })
  }, [view])

  if (view === 'full') {
    return (
      <>
        <Header />
        <div className="cd-ambient" aria-hidden="true" />
        <main id="main" tabIndex={-1} className="cd-full-portfolio">
          <Hero />
          <FullProjects />
          <Experience />
          <About />
          <Research />
          <Evidence />
          <Writing />
          <News />
          <Contact />
        </main>
        <Footer />
      </>
    )
  }

  return (
    <>
      <div className="cd-ambient hidden dark:block" aria-hidden="true" />
      <PortfolioAbstract showFull={() => {
        setView('full')
        window.scrollTo({ top: 0, behavior: 'instant' })
      }} />
    </>
  )
}
