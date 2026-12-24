'use client'

import Link from 'next/link'
import { ArrowLeft, ArrowRight, Clock } from 'lucide-react'
import { useI18n } from '@/lib/i18n'
import PostDates from '@/components/PostDates'
import { getAllBlogPostsMeta } from '@/lib/blog-posts-meta'
import { useHomeHref } from '@/lib/portfolio-view'
import { serializeJsonLd } from '@/lib/serialize-json-ld'

const copy = {
  title: { en: 'Blog', de: 'Blog', fr: 'Blog', es: 'Blog', ar: 'المدونة' },
  subtitle: {
    en: 'Research notes, product lessons, and writing on applied AI.',
    de: 'Forschungsnotizen, Produktlektionen und Texte über angewandte KI.',
    fr: "Notes de recherche, leçons produit et articles sur l'IA appliquée.",
    es: 'Notas de investigación, lecciones de producto y textos sobre IA aplicada.',
    ar: 'ملاحظات بحثية ودروس من المنتجات ومقالات عن الذكاء الاصطناعي التطبيقي.',
  },
  backHome: {
    en: 'Back to home',
    de: 'Zur Startseite',
    fr: 'Retour à l’accueil',
    es: 'Volver al inicio',
    ar: 'العودة إلى الرئيسية',
  },
  readMore: {
    en: 'Read more',
    de: 'Weiterlesen',
    fr: 'Lire la suite',
    es: 'Leer más',
    ar: 'اقرأ المزيد',
  },
} as const

export default function BlogPageClient() {
  const { lang, t } = useI18n()
  const homeHref = useHomeHref()
  const posts = getAllBlogPostsMeta(lang)

  // JSON-LD is built client-side (the post data already ships in this chunk)
  // so the schema is not duplicated into the RSC flight payload. English is
  // the canonical crawl language.
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    name: 'Ahmed Mohammed AI/ML Blog',
    description: 'Articles on AI, machine learning, computer vision, and product engineering',
    url: 'https://ahmed-3m.github.io/blog/',
    author: {
      '@type': 'Person',
      name: 'Ahmed Mohammed',
    },
    blogPost: getAllBlogPostsMeta('en').map((post) => ({
      '@type': 'BlogPosting',
      headline: post.title,
      description: post.excerpt,
      datePublished: post.date,
      dateModified: post.lastModified ?? post.date,
      url: `https://ahmed-3m.github.io/blog/${post.slug}/`,
    })),
  }

  return (
    <main id="main" tabIndex={-1} className="min-h-screen pb-20 pt-24">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <div className="mx-auto max-w-4xl px-5">
        <Link href={homeHref} className="mb-8 inline-flex items-center gap-2 text-[var(--cd-accent)]">
          <ArrowLeft size={18} className="rtl:rotate-180" />
          {t(copy.backHome)}
        </Link>

        <h1 className="mb-2 text-4xl font-bold">{t(copy.title)}</h1>
        <p className="mb-8 text-[var(--cd-fg2)]">{t(copy.subtitle)}</p>

        <div className="space-y-6">
          {posts.map((post) => (
            <article
              key={post.slug}
              className="portfolio-feed-card"
            >
              <div className="mb-3 flex flex-wrap items-center gap-4 text-sm text-[var(--cd-fg3)]">
                <PostDates date={post.date} lastModified={post.lastModified} lang={lang} month="short" iconSize={14} />
                <span className="flex items-center gap-1">
                  <Clock size={14} />
                  {post.readingTime}
                </span>
              </div>

              <Link href={`/blog/${post.slug}/`} className="group">
                <h2 className="mb-3 text-xl font-semibold transition-colors group-hover:text-[var(--cd-accent)]">
                  {post.title}
                </h2>
              </Link>

              <p className="mb-4 text-[var(--cd-fg2)]">{post.excerpt}</p>

              <div className="flex items-center justify-between gap-4 max-sm:flex-col max-sm:items-start">
                <div className="flex flex-wrap gap-2">
                  {post.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded px-2 py-1 text-xs"
                      style={{ background: 'var(--cd-elev)', color: 'var(--cd-fg2)' }}
                    >
                      {tag}
                    </span>
                  ))}
                </div>

                <Link
                  href={`/blog/${post.slug}/`}
                  className="inline-flex items-center gap-1 font-medium text-[var(--cd-accent)]"
                >
                  {t(copy.readMore)}
                  <ArrowRight size={16} className="rtl:rotate-180" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </div>
    </main>
  )
}
