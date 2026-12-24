'use client'

import Link from 'next/link'
import { ArrowLeft, Clock, Tag } from 'lucide-react'
import { useI18n } from '@/lib/i18n'
import PostDates from '@/components/PostDates'
import { getBlogPost } from '@/lib/blog-posts'
import { useHomeHref } from '@/lib/portfolio-view'
import type { RelatedLink } from '@/lib/related-content'
import { serializeJsonLd } from '@/lib/serialize-json-ld'

function formatContent(content: string | undefined) {
  if (!content) return ''

  const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char]!)

  const cleanUrl = (rawUrl: string) => {
    let url = rawUrl
    let previousUrl = ''

    while (url !== previousUrl) {
      previousUrl = url
      url = url.replace(/[.,;:!?`]+$/, '')
      const openParentheses = (url.match(/\(/g) ?? []).length
      let closeParentheses = (url.match(/\)/g) ?? []).length

      while (url.endsWith(')') && closeParentheses > openParentheses) {
        url = url.slice(0, -1)
        closeParentheses -= 1
      }
    }

    return url
  }

  // Inline transform shared by headings, paragraphs, and list items: tokenize
  // inline code, markdown links, and bare URLs first, escape raw HTML on all
  // surrounding text, then apply bold and italic formatting and restore safe HTML spans.
  const inline = (text: string) => {
    // 1. Inline code: `...`
    const codeSpans: string[] = []
    let s = text.replace(/\0/g, '').replace(/`([^`]+)`/g, (_, code) => {
      const idx = codeSpans.length
      // Short code such as `c = 1` stays on one line; longer code may still wrap.
      const nowrap = code.length <= 14 ? 'whitespace-nowrap ' : ''
      codeSpans.push(`<code dir="ltr" class="${nowrap}px-1.5 py-0.5 rounded bg-[var(--cd-elev)] text-[var(--cd-fg1)] font-mono text-sm">${escapeHtml(code)}</code>`)
      return `\0CODE_${idx}\0`
    })

    // 2. Markdown links: [text](https://...)
    const links: string[] = []
    s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, (_, label, url) => {
      const idx = links.length
      links.push(`<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer" class="underline text-[var(--cd-accent)] hover:underline">${escapeHtml(label)}</a>`)
      return `\0LINK_${idx}\0`
    })

    // 3. Match bold spans and bare URLs from left to right so stars inside a URL
    // remain part of the link unless an opening bold delimiter came first.
    const bareUrl = /https?:\/\/[^\s<>"\0]+/g
    const saveBareUrl = (rawUrl: string) => {
      const url = cleanUrl(rawUrl)
      const trailing = rawUrl.slice(url.length)
      const idx = links.length
      links.push(`<a href="${escapeHtml(url)}" class="text-[var(--cd-accent)] underline underline-offset-2 hover:underline" target="_blank" rel="noopener noreferrer">${escapeHtml(url)}</a>`)
      return `\0LINK_${idx}\0${trailing}`
    }
    const boldOrBareUrl = new RegExp(`\\*\\*(.+?)\\*\\*(?!\\*)|${bareUrl.source}`, 'g')
    s = s.replace(boldOrBareUrl, (match, bold: string | undefined) =>
      bold === undefined ? saveBareUrl(match) : `**${bold.replace(bareUrl, saveBareUrl)}**`
    )

    // 4. Escape raw HTML in surrounding prose before applying bold or restoring spans
    s = escapeHtml(s)

    // 5. Bold: **text**, then italics: *text* (Arabic script has no italics)
    s = s.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    s = s.replace(/(^|[\s(])\*(?=\S)([^*]+?)\*(?=$|[\s.,;:!?)])/g, '$1<em class="rtl:not-italic">$2</em>')

    // 6. Restore placeholders
    s = s.replace(/\0LINK_(\d+)\0/g, (_, idx) => links[Number(idx)] ?? '')
    s = s.replace(/\0CODE_(\d+)\0/g, (_, idx) => codeSpans[Number(idx)] ?? '')

    return s
  }

  return content
    .trim()
    .split('\n\n')
    .map((block) => {
      if (block.startsWith('## ')) {
        return `<h2 class="text-2xl font-bold mt-8 mb-4">${inline(block.slice(3))}</h2>`
      }
      if (block.startsWith('### ')) {
        return `<h3 class="text-xl font-semibold mt-6 mb-3">${inline(block.slice(4))}</h3>`
      }
      if (block.startsWith('```')) {
        const code = block.replace(/```[\w]*\n?/g, '').replace(/```/g, '')
        return `<pre dir="ltr" class="mb-4 overflow-x-auto rounded-lg border border-[var(--cd-b0)] bg-[var(--cd-elev)] p-4"><code>${escapeHtml(code)}</code></pre>`
      }
      if (block.startsWith('- ')) {
        const items = block
          .split('\n')
          .map((item) => `<li>${inline(item.replace(/^- /, ''))}</li>`)
          .join('')
        return `<ul class="mb-4 list-disc space-y-2 ps-6 text-[var(--cd-fg2)]">${items}</ul>`
      }
      if (/^\d+\./.test(block)) {
        const items = block
          .split('\n')
          .map((item) => `<li>${inline(item.replace(/^\d+\.\s*/, ''))}</li>`)
          .join('')
        return `<ol class="mb-4 list-decimal space-y-2 ps-6 text-[var(--cd-fg2)]">${items}</ol>`
      }

      return `<p class="mb-4 leading-relaxed text-[var(--cd-fg2)]">${inline(block)}</p>`
    })
    .join('')
}

const copy = {
  backBlog: {
    en: 'Back to blog',
    de: 'Zurück zum Blog',
    fr: 'Retour au blog',
    es: 'Volver al blog',
    ar: 'العودة إلى المدونة',
  },
  faq: {
    en: 'Frequently Asked Questions',
    de: 'Häufige Fragen',
    fr: 'Questions fréquentes',
    es: 'Preguntas frecuentes',
    ar: 'الأسئلة الشائعة',
  },
  breadcrumb: {
    en: 'Breadcrumb',
    de: 'Brotkrümelnavigation',
    fr: 'Fil d’Ariane',
    es: 'Ruta de navegación',
    ar: 'مسار التنقل',
  },
  viewAll: {
    en: 'View all posts',
    de: 'Alle Beiträge ansehen',
    fr: 'Voir tous les articles',
    es: 'Ver todos los artículos',
    ar: 'عرض كل المقالات',
  },
  writtenBy: {
    en: 'Written by Ahmed Mohammed',
    de: 'Geschrieben von Ahmed Mohammed',
    fr: 'Écrit par Ahmed Mohammed',
    es: 'Escrito por Ahmed Mohammed',
    ar: 'بقلم أحمد محمد',
  },
  relatedCaseStudy: {
    en: 'Related case study',
    de: 'Passende Fallstudie',
    fr: 'Étude de cas liée',
    es: 'Caso de estudio relacionado',
    ar: 'دراسة حالة ذات صلة',
  },
  home: { en: 'Home', de: 'Startseite', fr: 'Accueil', es: 'Inicio', ar: 'الرئيسية' },
  blog: { en: 'Blog', de: 'Blog', fr: 'Blog', es: 'Blog', ar: 'المدونة' },
} as const

export default function BlogPostClient({
  slug,
  relatedCaseStudies = [],
}: {
  slug: string
  /** From getRelatedCaseStudies() in the server page, so the project catalog stays out of this bundle. */
  relatedCaseStudies?: RelatedLink[]
}) {
  const { lang, t } = useI18n()
  const homeHref = useHomeHref()
  const post = getBlogPost(slug, lang)

  if (!post) return null

  // JSON-LD is built client-side (the post data already ships in this chunk)
  // so the schema is not duplicated into the RSC flight payload. English is
  // the canonical crawl language.
  const schemaPost = getBlogPost(slug, 'en')
  const jsonLd = schemaPost && {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: schemaPost.title,
    description: schemaPost.excerpt,
    image: `https://ahmed-3m.github.io${schemaPost.ogImage ?? '/og-image.png'}`,
    author: {
      '@type': 'Person',
      name: 'Ahmed Mohammed',
      url: 'https://ahmed-3m.github.io',
      image: 'https://ahmed-3m.github.io/headshot.jpg',
    },
    datePublished: schemaPost.date,
    dateModified: schemaPost.lastModified ?? schemaPost.date,
    publisher: {
      '@type': 'Person',
      name: 'Ahmed Mohammed',
      image: 'https://ahmed-3m.github.io/headshot.jpg',
    },
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': `https://ahmed-3m.github.io/blog/${schemaPost.slug}/`,
    },
    keywords: schemaPost.tags.join(', '),
    wordCount: schemaPost.content ? schemaPost.content.split(/\s+/).length : 0,
  }
  const faqJsonLd =
    schemaPost &&
    schemaPost.faq.length > 0 && {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: schemaPost.faq.map((item) => ({
        '@type': 'Question',
        name: item.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.answer,
        },
      })),
    }
  // Mirrors the visible breadcrumb nav (Home / Blog / post); English names
  // only, matching the canonical crawl language.
  const breadcrumbJsonLd = schemaPost && {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: 'https://ahmed-3m.github.io/',
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Blog',
        item: 'https://ahmed-3m.github.io/blog/',
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: schemaPost.title,
        item: `https://ahmed-3m.github.io/blog/${schemaPost.slug}/`,
      },
    ],
  }

  return (
    <main id="main" tabIndex={-1} className="min-h-screen pb-20 pt-24">
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
        />
      )}
      {faqJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(faqJsonLd) }}
        />
      )}
      {breadcrumbJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbJsonLd) }}
        />
      )}
      <article className="mx-auto max-w-3xl px-5">
        <nav aria-label={t(copy.breadcrumb)} className="mb-6">
          <ol className="flex flex-wrap items-center gap-2 text-sm text-[var(--cd-fg3)]">
            <li>
              <Link href={homeHref} className="text-[var(--cd-accent)]">
                {t(copy.home)}
              </Link>
            </li>
            <li>/</li>
            <li>
              <Link href="/blog/" className="text-[var(--cd-accent)]">
                {t(copy.blog)}
              </Link>
            </li>
            <li>/</li>
            <li className="text-[var(--cd-fg2)]">{post.title}</li>
          </ol>
        </nav>

        <Link href="/blog/" className="mb-8 inline-flex items-center gap-2 text-[var(--cd-accent)]">
          <ArrowLeft size={18} className="rtl:rotate-180" />
          {t(copy.backBlog)}
        </Link>

        <header className="mb-8">
          <h1 className="mb-4 hyphens-auto break-words text-3xl font-bold sm:text-4xl">{post.title}</h1>
          <p className="mb-5 text-lg text-[var(--cd-fg2)]">{post.excerpt}</p>

          <div className="glass-surface glass-subtle glass-noise p-4 sm:p-5">
            <div className="flex flex-wrap items-center gap-4 text-sm text-[var(--cd-fg2)]">
              <PostDates date={post.date} lastModified={post.lastModified} lang={lang} month="long" iconSize={16} />
              <span className="flex items-center gap-1">
                <Clock size={16} />
                {post.readingTime}
              </span>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {post.tags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1 rounded-full border px-3 py-1 text-sm"
                  style={{
                    background: 'var(--cd-accent-dim)',
                    borderColor: 'var(--cd-b-accent)',
                    color: 'var(--cd-fg1)',
                  }}
                >
                  <Tag size={12} />
                  {tag}
                </span>
              ))}
            </div>
          </div>
        </header>

        <div
          className="prose max-w-none"
          dangerouslySetInnerHTML={{ __html: formatContent(post.content) }}
        />

        {post.faq.length > 0 && (
          <section className="mt-12 border-t border-[var(--cd-b0)] pt-8">
            <h2 className="mb-6 text-2xl font-bold">{t(copy.faq)}</h2>
            <div className="space-y-6">
              {post.faq.map((item, index) => (
                <div key={`${item.question}-${index}`}>
                  <h3 className="mb-2 text-lg font-semibold">{item.question}</h3>
                  <p className="leading-relaxed text-[var(--cd-fg2)]">{item.answer}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {relatedCaseStudies.length > 0 && (
          <section className="mt-12 border-t border-[var(--cd-b0)] pt-8" aria-labelledby="related-case-study-title">
            <h2 id="related-case-study-title" className="mb-4 text-2xl font-bold">{t(copy.relatedCaseStudy)}</h2>
            <ul className="space-y-2">
              {relatedCaseStudies.map((study) => (
                <li key={study.href}>
                  <Link href={study.href} className="font-medium text-[var(--cd-accent)]">
                    {t(study.title)}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <footer className="mt-12 flex items-center justify-between gap-4 border-t border-[var(--cd-b0)] pt-8 max-sm:flex-col max-sm:items-start">
          <Link href="/blog/" className="font-medium text-[var(--cd-accent)]">
            {t(copy.viewAll)}
          </Link>
          <div className="text-sm text-[var(--cd-fg3)]">{t(copy.writtenBy)}</div>
        </footer>
      </article>
    </main>
  )
}
