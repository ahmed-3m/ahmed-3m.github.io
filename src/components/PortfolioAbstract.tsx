'use client'

import { Fragment, useEffect, useRef } from 'react'
import Link from 'next/link'
import { Layers, Moon, Sun } from 'lucide-react'
import FrontDeskButton from '@/components/FrontDeskButton'
import ScheduleMeetingButton from '@/components/ScheduleMeetingButton'
import { contactCopy, contactEmail, contactSocials, elbostanRepository } from '@/lib/contact'
import { editorialCopy as editorial } from '@/lib/editorial-copy'
import { educationDegrees } from '@/lib/education-copy'
import { getAllBlogPostsMeta } from '@/lib/blog-posts-meta'
import { isLanguage, languageOptions, useI18n, type TranslationMap } from '@/lib/i18n'
import { diffusionExplorerHref, portfolioCopy as copy, selectedWork } from '@/lib/portfolio-copy'
import { useTheme } from '@/lib/ThemeContext'
import styles from './PortfolioAbstract.module.css'

const outcomes = {
  'inkjet-ood': editorial.inkjet,
  'diffusion-ood': editorial.diffusion,
  sihem: editorial.sihem,
} satisfies Record<(typeof selectedWork)[number]['slug'], TranslationMap>

const mergeproofRepository = 'https://github.com/ahmed-3m/mergeproof'
const playgroundHref = '/?view=full#mergeproof-playground'

const secondaryLinks = [
  { id: 'research', href: '/research/', label: copy.research },
  { id: 'evidence', href: '/research/#evidence', label: copy.evidence },
  { id: 'ood-explorer', href: diffusionExplorerHref, label: copy.explorer },
  { id: 'writing', href: '/blog/', label: copy.writing },
  { id: 'news', href: '/news/', label: copy.news },
  { href: '/impressum/', label: editorial.impressum },
  { href: '/privacy/', label: editorial.privacy },
]

export default function PortfolioAbstract({ showFull }: { showFull: () => void }) {
  const { lang, setLanguage, t } = useI18n()
  const { theme, toggleTheme } = useTheme()
  const more = useRef<HTMLDetailsElement>(null)
  const latestPosts = getAllBlogPostsMeta(lang).slice(0, 3)

  useEffect(() => {
    function revealDeepLink() {
      const target = document.getElementById(window.location.hash.slice(1))
      if (target && more.current?.contains(target)) {
        more.current.open = true
        target.scrollIntoView({ behavior: 'instant' })
      }
    }

    revealDeepLink()
    window.addEventListener('hashchange', revealDeepLink)
    return () => window.removeEventListener('hashchange', revealDeepLink)
  }, [])

  return (
    <div className={styles.shell}>
      <main id="main" tabIndex={-1} className="editorial-page">
        <header id="hero" className={styles.hero} aria-labelledby="portfolio-name">
          <div className={styles.heroControls}>
            <Link className={styles.control} href="/?view=full" onNavigate={(event) => {
              event.preventDefault()
              showFull()
            }}>
              <Layers size={16} aria-hidden="true" />
              {t(copy.fullPortfolio)}
            </Link>
            <button type="button" className={styles.control} onClick={toggleTheme}
              aria-label={`${t(editorial.theme)}: ${t(theme === 'dark' ? editorial.light : editorial.dark)}`}>
              {theme === 'dark' ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
              {t(theme === 'dark' ? editorial.light : editorial.dark)}
            </button>
          </div>
          <h1 id="portfolio-name"><bdi>Ahmed Mohammed</bdi></h1>
          <p className={styles.role}>{t(copy.role)}</p>
          <p className={styles.lede} data-speakable>{t(editorial.lede)}</p>
          <p className={styles.meta}>{t(copy.location)} · {t(copy.availability)}</p>
          <div className={styles.heroLinks}>
            <a href={`mailto:${contactEmail}`}>{t(editorial.email)}</a>
            <a href={contactSocials[0].href}>GitHub</a>
            <a href="/cv.pdf">{t(copy.cv)}</a>
          </div>
        </header>

        <section id="projects" className={styles.section} aria-labelledby="portfolio-work-title">
          <h2 id="portfolio-work-title">{t(copy.work)}</h2>
          <ul className={styles.work} role="list">
            {selectedWork.map((project) => (
              <li key={project.slug}>
                <h3><Link href={project.href}>{t(project.title)}</Link></h3>
                <p>{t(outcomes[project.slug])}</p>
                <div className={styles.workMeta}>
                  <Tags tags={project.tags.map((tag) => typeof tag === 'string' ? tag : t(tag))} />
                  {project.slug !== 'sihem' && (
                    <Link href={`${project.href}#evaluation`} aria-label={`${t(project.title)} · ${t(copy.seeEvaluation)}`}>
                      {t(copy.seeEvaluation)}
                    </Link>
                  )}
                </div>
              </li>
            ))}
            <li id="mergeproof-playground">
              <h3><a href={mergeproofRepository}><bdi>mergeproof</bdi></a></h3>
              <p>{t(editorial.mergeproof)}</p>
              <div className={styles.workMeta}>
                <Tags tags={['JavaScript', 'npm']} />
                <a href={playgroundHref}>{t(editorial.playground)}</a>
              </div>
            </li>
            <li>
              <h3><a href={elbostanRepository}>{t(editorial.elbostan)}</a></h3>
              <p>{t(editorial.elbostanOutcome)}</p>
              <div className={styles.workMeta}>
                <Tags tags={['Messenger', t(editorial.customerSupport)]} />
              </div>
            </li>
          </ul>
        </section>

        <section id="about" className={`${styles.section} ${styles.experience}`} aria-labelledby="portfolio-experience-title">
          <h2 id="portfolio-experience-title">{t(editorial.focus)}</h2>
          <ul role="list">
            <li>{t(editorial.vision)}</li>
            <li>{t(copy.degreeBadge)}</li>
            <li>{t(educationDegrees.bachelors)}</li>
          </ul>

          <div className={styles.moreLinks}>
            <Link id="experience" href="/about/#experience">{t(copy.experience)}</Link>
          </div>

          <details className={styles.more} ref={more}>
            <summary>{t(editorial.more)}</summary>
            <p>{t(contactCopy.sub)}</p>
            <p>{t(contactCopy.workPermit)}</p>
            <ul className={styles.moreLinks} role="list">
              {contactSocials.slice(1).map(({ label, href }) => (
                <li key={href}><a href={href}><bdi>{label}</bdi></a></li>
              ))}
              <li><ScheduleMeetingButton variant="link" compact className={styles.linkButton} /></li>
              <li><FrontDeskButton variant="link" compact className={styles.linkButton} /></li>
            </ul>
            <ul className={styles.moreLinks} role="list">
              <li><Link href="/about/">{t(copy.moreAbout)}</Link></li>
              {secondaryLinks.map(({ id, href, label }) => (
                <li key={href}><Link id={id} href={href}>{t(label)}</Link></li>
              ))}
            </ul>
            <ul className={styles.posts} role="list">
              {latestPosts.map((post) => (
                <li key={post.slug}><Link href={`/blog/${post.slug}/`}>{post.title}</Link></li>
              ))}
            </ul>
            <div className={styles.preferences}>
              <label>
                {t(editorial.language)}
                <select value={lang} onChange={(event) => {
                  const value = event.currentTarget.value
                  if (isLanguage(value)) setLanguage(value)
                }}>
                  {languageOptions.map(({ code, label }) => (
                    <option key={code} value={code} lang={code}>{label}</option>
                  ))}
                </select>
              </label>
            </div>
          </details>
        </section>
      </main>

      <footer id="contact" className={styles.footer}>
        <a href={`mailto:${contactEmail}`}><bdi>{contactEmail}</bdi></a>
        <span><bdi>© 2026 Ahmed Mohammed</bdi></span>
      </footer>
    </div>
  )
}

function Tags({ tags }: { tags: readonly string[] }) {
  return (
    <span className={styles.meta}>
      {tags.map((tag, index) => (
        <Fragment key={tag}>
          {index > 0 && ' · '}
          <bdi>{tag}</bdi>
        </Fragment>
      ))}
    </span>
  )
}
