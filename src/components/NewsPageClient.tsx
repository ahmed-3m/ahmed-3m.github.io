'use client'

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { ArrowLeft, ArrowUpRight, Calendar, Check, Link2, Rss, Search, X } from 'lucide-react'
import { useI18n, type TranslationMap } from '@/lib/i18n'
import { languageLocale, parseQueryLanguage } from '@/lib/i18n-config'
import { readHistoryStateForUpdate } from '@/lib/history-state'
import {
  canonicalizeNewsFilterSearch,
  parseNewsFilterSearch,
  serializeNewsFilterSearch,
  type NewsFilterCategory,
} from '@/lib/news-filter-url'
import {
  buildNewsPermalink,
  parseNewsHashTarget,
  requiredVisibleCountForHash,
} from '@/lib/news-permalink'
import { getAllNews, newsCategoryLabels } from '@/lib/news-items'
import { useHomeHref } from '@/lib/portfolio-view'
import { serializeJsonLd } from '@/lib/serialize-json-ld'

type Filter = NewsFilterCategory

const PAGE_SIZE = 24
const COLLAPSED_TAG_COUNT = 14

const copy = {
  title: { en: 'News', de: 'News', fr: 'Actualités', es: 'Noticias', ar: 'الأخبار' },
  subtitle: {
    en: 'An automated AI pipeline I built picks the news and writes a short comment on each item. The comments and translations are AI-generated; the comments are not my personal opinions.',
    de: 'Eine von mir gebaute, automatisierte KI-Pipeline wählt die News aus und schreibt zu jeder einen kurzen Kommentar. Kommentare und Übersetzungen sind KI-generiert; die Kommentare sind nicht meine persönliche Meinung.',
    fr: "Un pipeline d'IA automatisé que j'ai construit choisit les actualités et rédige un court commentaire pour chacune. Les commentaires et les traductions sont générés par IA ; les commentaires n'expriment pas mon opinion personnelle.",
    es: 'Un pipeline de IA automatizado que construí elige las noticias y escribe un breve comentario sobre cada una. Los comentarios y las traducciones están generados por IA; los comentarios no son mi opinión personal.',
    ar: 'نظام آلي قائم على الذكاء الاصطناعي بنيتُه بنفسي يختار الأخبار ويكتب تعليقًا موجزًا على كل خبر. التعليقات والترجمات مولَّدة بالذكاء الاصطناعي، والتعليقات ليست آرائي الشخصية.',
  },
  aiComment: { en: 'AI comment:', de: 'KI-Kommentar:', fr: 'Commentaire IA :', es: 'Comentario de IA:', ar: 'تعليق بالذكاء الاصطناعي:' },
  backHome: { en: 'Back to home', de: 'Zur Startseite', fr: "Retour à l'accueil", es: 'Volver al inicio', ar: 'العودة إلى الرئيسية' },
  all: { en: 'All', de: 'Alle', fr: 'Tout', es: 'Todo', ar: 'الكل' },
  filterAria: {
    en: 'Filter news by category',
    de: 'Nachrichten nach Kategorie filtern',
    fr: 'Filtrer les actualités par catégorie',
    es: 'Filtrar noticias por categoría',
    ar: 'تصفية الأخبار حسب الفئة',
  },
  searchPlaceholder: {
    en: 'Search news or tags…',
    de: 'News oder Tags suchen…',
    fr: 'Rechercher actus ou tags…',
    es: 'Buscar noticias o etiquetas…',
    ar: 'ابحث في الأخبار أو الوسوم…',
  },
  searchAria: {
    en: 'Search news items',
    de: 'Nachrichten durchsuchen',
    fr: 'Rechercher dans les actualités',
    es: 'Buscar en noticias',
    ar: 'البحث في الأخبار',
  },
  clearSearch: {
    en: 'Clear search',
    de: 'Suche löschen',
    fr: 'Effacer la recherche',
    es: 'Borrar búsqueda',
    ar: 'مسح البحث',
  },
  sourceAria: {
    en: 'Filter news by source',
    de: 'Nach Quelle filtern',
    fr: 'Filtrer par source',
    es: 'Filtrar por fuente',
    ar: 'تصفية حسب المصدر',
  },
  allSources: {
    en: 'All sources',
    de: 'Alle Quellen',
    fr: 'Toutes les sources',
    es: 'Todas las fuentes',
    ar: 'كل المصادر',
  },
  topicsLabel: {
    en: 'Topics',
    de: 'Themen-Tags',
    fr: 'Thèmes',
    es: 'Etiquetas',
    ar: 'الوسوم',
  },
  topicsAria: {
    en: 'Filter news by topic tag',
    de: 'Nach Thema-Tag filtern',
    fr: 'Filtrer par tag thématique',
    es: 'Filtrar por etiqueta temática',
    ar: 'تصفية الأخبار حسب الوسم',
  },
  showAllTags: {
    en: 'Show all {count} tags',
    de: 'Alle {count} Tags anzeigen',
    fr: 'Voir les {count} tags',
    es: 'Ver las {count} etiquetas',
    ar: 'عرض كل الوسوم ({count})',
  },
  showFewerTags: {
    en: 'Show top tags',
    de: 'Weniger Tags',
    fr: 'Réduire les tags',
    es: 'Ver menos etiquetas',
    ar: 'عرض أهم الوسوم',
  },
  showingCount: {
    en: 'Showing {shown} of {total} items',
    de: '{shown} von {total} Einträgen',
    fr: '{shown} sur {total} actualités',
    es: 'Mostrando {shown} de {total} noticias',
    ar: 'عرض {shown} من أصل {total} خبرًا',
  },
  clearFilters: {
    en: 'Clear filters',
    de: 'Filter zurücksetzen',
    fr: 'Réinitialiser les filtres',
    es: 'Limpiar filtros',
    ar: 'إعادة ضبط التصفية',
  },
  readSource: { en: 'Read source', de: 'Quelle lesen', fr: 'Lire la source', es: 'Leer la fuente', ar: 'اقرأ المصدر' },
  rssFeed: { en: 'RSS feed', de: 'RSS-Feed', fr: 'Flux RSS', es: 'Feed RSS', ar: 'خلاصة RSS' },
  copyLink: { en: 'Copy link', de: 'Link kopieren', fr: 'Copier le lien', es: 'Copiar enlace', ar: 'نسخ الرابط' },
  copiedLink: { en: 'Copied', de: 'Kopiert', fr: 'Copié', es: 'Copiado', ar: 'تم النسخ' },
  showMore: {
    en: 'Show more ({count} remaining)',
    de: 'Mehr anzeigen ({count} weitere)',
    fr: 'Afficher plus ({count} restants)',
    es: 'Mostrar más ({count} restantes)',
    ar: 'عرض المزيد (المتبقي: {count})',
  },
  empty: {
    en: 'No news items match the active filters.',
    de: 'Keine Einträge entsprechen den aktiven Filtern.',
    fr: 'Aucune actualité ne correspond aux filtres actifs.',
    es: 'Ninguna noticia coincide con los filtros activos.',
    ar: 'لا توجد أخبار تطابق عوامل التصفية الحالية.',
  },
} satisfies Record<string, TranslationMap>

function NewsSearchParamsObserver({ onSearchChange }: { onSearchChange: (search: string) => void }) {
  const searchParams = useSearchParams()
  const serialized = searchParams.toString()

  useEffect(() => {
    const nextSearch = serialized ? `?${serialized}` : ''
    queueMicrotask(() => onSearchChange(nextSearch))
  }, [serialized, onSearchChange])

  return null
}

export default function NewsPageClient() {
  const { lang, t } = useI18n()
  const homeHref = useHomeHref()
  const [filter, setFilter] = useState<Filter>('all')
  const [selectedTags, setSelectedTags] = useState<string[]>([])
  const [selectedSource, setSelectedSource] = useState<string>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [showAllTags, setShowAllTags] = useState(false)
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)
  const [hydratedUrl, setHydratedUrl] = useState(false)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const lastFilterSearchRef = useRef<string | null>(null)
  const pendingHashScrollRef = useRef<string | null>(null)
  const copyTimerRef = useRef<number | null>(null)
  const locale = languageLocale[lang]

  const all = useMemo(() => getAllNews(lang), [lang])

  const syncFiltersFromSearch = useCallback((rawSearch: string) => {
    const incomingCanonical = canonicalizeNewsFilterSearch(rawSearch)
    if (lastFilterSearchRef.current === incomingCanonical) return
    lastFilterSearchRef.current = incomingCanonical
    const parsed = parseNewsFilterSearch(rawSearch)
    setFilter(parsed.filter)
    setSelectedTags(parsed.selectedTags)
    setSelectedSource(parsed.selectedSource)
    setSearchQuery(parsed.searchQuery)
    setVisibleCount(PAGE_SIZE)
    setHydratedUrl(true)
  }, [])

  // Sync filter state on browser Back/Forward in addition to client-side Link query navigations.
  useEffect(() => {
    if (typeof window === 'undefined') return
    const handlePopState = () => {
      syncFiltersFromSearch(window.location.search)
    }
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [syncFiltersFromSearch])

  // Keep URL query params in sync via replaceState so Back always returns home in one click.
  useEffect(() => {
    if (!hydratedUrl || typeof window === 'undefined') return
    const state = { filter, selectedTags, selectedSource, searchQuery }
    const nextSearch = serializeNewsFilterSearch(state, window.location.search)
    const nextHref = `${window.location.pathname}${nextSearch}${window.location.hash}`
    const currentHref = `${window.location.pathname}${window.location.search}${window.location.hash}`
    if (nextHref !== currentHref) {
      lastFilterSearchRef.current = serializeNewsFilterSearch(state)
      window.history.replaceState(readHistoryStateForUpdate(), '', nextHref)
    }
  }, [hydratedUrl, filter, selectedTags, selectedSource, searchQuery])

  const normalizedQuery = searchQuery.trim().toLowerCase()

  // Items matching Category + Source + Search (used to compute live tag counts).
  const preTagFiltered = useMemo(() => {
    return all.filter((item) => {
      if (filter !== 'all' && item.category !== filter) return false
      if (selectedSource !== 'all' && item.source !== selectedSource) return false
      if (normalizedQuery) {
        const inHeadline = item.headline.toLowerCase().includes(normalizedQuery)
        const inTake = item.take.toLowerCase().includes(normalizedQuery)
        const inSource = item.source.toLowerCase().includes(normalizedQuery)
        const inTags = (item.tags ?? []).some((tag) => tag.includes(normalizedQuery))
        if (!inHeadline && !inTake && !inSource && !inTags) return false
      }
      return true
    })
  }, [all, filter, selectedSource, normalizedQuery])

  const filteredItems = useMemo(() => {
    if (selectedTags.length === 0) return preTagFiltered
    return preTagFiltered.filter((item) => {
      const itemTags = item.tags ?? []
      return selectedTags.every((tag) => itemTags.includes(tag))
    })
  }, [preTagFiltered, selectedTags])

  const visibleItems = useMemo(
    () => filteredItems.slice(0, visibleCount),
    [filteredItems, visibleCount],
  )
  const remainingCount = Math.max(0, filteredItems.length - visibleItems.length)

  // Clean up any pending copy-feedback timer on unmount.
  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current)
    }
  }, [])

  // Auto-expand pagination and scroll to `#<id>` deep links (including RSS permalinks).
  useEffect(() => {
    if (typeof window === 'undefined') return
    const filteredIds = filteredItems.map((item) => item.id)
    const revealHashTarget = () => {
      const targetId = parseNewsHashTarget(window.location.hash)
      if (!targetId) return
      if (!filteredIds.includes(targetId)) return
      pendingHashScrollRef.current = targetId
      queueMicrotask(() => {
        setVisibleCount((prev) => requiredVisibleCountForHash(filteredIds, targetId, PAGE_SIZE, prev))
      })
    }
    revealHashTarget()
    window.addEventListener('hashchange', revealHashTarget)
    return () => window.removeEventListener('hashchange', revealHashTarget)
  }, [filteredItems])

  useEffect(() => {
    if (typeof window === 'undefined') return
    const targetId = pendingHashScrollRef.current
    if (!targetId) return
    const el = document.getElementById(targetId)
    if (!el) return
    pendingHashScrollRef.current = null
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' })
  }, [visibleItems])

  const handleCopyLink = useCallback(async (id: string) => {
    const permalink = buildNewsPermalink(id, parseQueryLanguage(window.location.search))
    let copied = false
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(permalink)
        copied = true
      }
    } catch {
      copied = false
    }
    if (!copied && typeof document !== 'undefined') {
      try {
        const textarea = document.createElement('textarea')
        textarea.value = permalink
        textarea.setAttribute('readonly', '')
        textarea.style.position = 'fixed'
        textarea.style.opacity = '0'
        document.body.appendChild(textarea)
        textarea.select()
        copied = document.execCommand('copy')
        document.body.removeChild(textarea)
      } catch {
        copied = false
      }
    }
    if (copied) {
      setCopiedId(id)
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current)
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedId((current) => (current === id ? null : current))
        copyTimerRef.current = null
      }, 2000)
    }
  }, [])

  const filters = useMemo<Array<{ key: Filter; label: TranslationMap; count: number }>>(() => {
    let aiCount = 0
    let agenticCount = 0
    for (const item of all) {
      if (item.category === 'ai') aiCount += 1
      else if (item.category === 'agentic') agenticCount += 1
    }
    return [
      { key: 'all', label: copy.all, count: all.length },
      { key: 'agentic', label: newsCategoryLabels.agentic, count: agenticCount },
      { key: 'ai', label: newsCategoryLabels.ai, count: aiCount },
    ]
  }, [all])

  const sources = useMemo(() => {
    const counts = new Map<string, number>()
    for (const item of all) {
      if (filter !== 'all' && item.category !== filter) continue
      counts.set(item.source, (counts.get(item.source) ?? 0) + 1)
    }
    if (selectedSource !== 'all' && !counts.has(selectedSource)) {
      counts.set(selectedSource, 0)
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
  }, [all, filter, selectedSource])

  const tagCounts = useMemo(() => {
    const counts = new Map<string, number>()
    for (const item of preTagFiltered) {
      for (const tag of item.tags ?? []) {
        counts.set(tag, (counts.get(tag) ?? 0) + 1)
      }
    }
    for (const activeTag of selectedTags) {
      if (!counts.has(activeTag)) counts.set(activeTag, 0)
    }
    return Array.from(counts.entries()).sort((a, b) => {
      const aSelected = selectedTags.includes(a[0]) ? 1 : 0
      const bSelected = selectedTags.includes(b[0]) ? 1 : 0
      if (aSelected !== bSelected) return bSelected - aSelected
      return b[1] - a[1] || a[0].localeCompare(b[0])
    })
  }, [preTagFiltered, selectedTags])

  const displayedTags = useMemo(
    () => (showAllTags ? tagCounts : tagCounts.slice(0, COLLAPSED_TAG_COUNT)),
    [showAllTags, tagCounts],
  )

  const hasActiveFilters =
    filter !== 'all' ||
    selectedTags.length > 0 ||
    selectedSource !== 'all' ||
    normalizedQuery.length > 0

  const handleFilterChange = (nextFilter: Filter) => {
    setFilter(nextFilter)
    setVisibleCount(PAGE_SIZE)
  }

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag],
    )
    setVisibleCount(PAGE_SIZE)
  }

  const resetAllFilters = () => {
    setFilter('all')
    setSelectedTags([])
    setSelectedSource('all')
    setSearchQuery('')
    setVisibleCount(PAGE_SIZE)
  }

  // JSON-LD is built client-side (the news data already ships in this chunk)
  // so the schema is not duplicated into the RSC flight payload. English is
  // the canonical crawl language.
  const jsonLd = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: 'AI & Agentic AI News',
      description: 'AI and agentic AI news selected by an automated AI pipeline, each with a short AI-generated comment.',
      url: 'https://ahmed-3m.github.io/news/',
      hasPart: getAllNews('en').map((item) => ({
        '@type': 'NewsArticle',
        headline: item.headline,
        datePublished: item.date,
        url: item.url,
        abstract: item.take,
      })),
    }),
    [],
  )

  return (
    <main id="main" tabIndex={-1} className="min-h-screen pb-20 pt-24">
      <Suspense fallback={null}>
        <NewsSearchParamsObserver onSearchChange={syncFiltersFromSearch} />
      </Suspense>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <div className="mx-auto max-w-4xl px-5">
        <Link href={homeHref} className="mb-8 inline-flex items-center gap-2 text-[var(--cd-accent)]">
          <ArrowLeft size={18} className="rtl:rotate-180" />
          {t(copy.backHome)}
        </Link>

        <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-4xl font-bold">{t(copy.title)}</h1>
          <a
            href="/news/feed.xml"
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--cd-b1)] bg-[var(--cd-surf)] px-3 py-1 text-xs font-medium text-[var(--cd-fg2)] transition-colors hover:border-[var(--cd-accent)] hover:text-[var(--cd-accent)]"
          >
            <Rss size={13} aria-hidden="true" />
            <span>{t(copy.rssFeed)}</span>
          </a>
        </div>
        <p className="mb-6 text-[var(--cd-fg2)]">{t(copy.subtitle)}</p>

        <div className="news-filter-panel">
          <div className="news-filter-top">
            <div className="news-cat-group" role="group" aria-label={t(copy.filterAria)}>
              {filters.map(({ key, label, count }) => {
                const active = filter === key
                return (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleFilterChange(key)}
                    className={`news-cat-pill${active ? ' is-active' : ''}`}
                  >
                    <span>{t(label)}</span>
                    <span className="news-cat-count">
                      <bdi dir="ltr">({count})</bdi>
                    </span>
                  </button>
                )
              })}
            </div>

            <div className="news-search-row">
              <div className="news-search-box">
                <Search size={15} className="news-search-icon" aria-hidden="true" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(event) => {
                    setSearchQuery(event.target.value)
                    setVisibleCount(PAGE_SIZE)
                  }}
                  placeholder={t(copy.searchPlaceholder)}
                  aria-label={t(copy.searchAria)}
                  className="news-search-input"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('')
                      setVisibleCount(PAGE_SIZE)
                    }}
                    aria-label={t(copy.clearSearch)}
                    className="news-search-clear"
                  >
                    <X size={14} aria-hidden="true" />
                  </button>
                )}
              </div>

              <select
                value={selectedSource}
                onChange={(event) => {
                  setSelectedSource(event.target.value)
                  setVisibleCount(PAGE_SIZE)
                }}
                aria-label={t(copy.sourceAria)}
                className="news-source-select"
              >
                <option value="all">{t(copy.allSources)}</option>
                {sources.map(([sourceName, count]) => (
                  <option key={sourceName} value={sourceName}>
                    {sourceName} ({count})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {tagCounts.length > 0 && (
            <div className="news-tags-section">
              <div className="news-tags-header">
                <span className="news-tags-label">{t(copy.topicsLabel)}</span>
                {tagCounts.length > COLLAPSED_TAG_COUNT && (
                  <button
                    type="button"
                    className="news-tags-expand"
                    aria-expanded={showAllTags}
                    onClick={() => setShowAllTags((prev) => !prev)}
                  >
                    {showAllTags
                      ? t(copy.showFewerTags)
                      : t(copy.showAllTags).replace('{count}', String(tagCounts.length))}
                  </button>
                )}
              </div>

              <div className="news-tags-cloud" role="group" aria-label={t(copy.topicsAria)}>
                {displayedTags.map(([tag, count]) => {
                  const active = selectedTags.includes(tag)
                  return (
                    <button
                      key={tag}
                      type="button"
                      dir="ltr"
                      aria-pressed={active}
                      onClick={() => toggleTag(tag)}
                      className={`news-tag-chip${active ? ' is-active' : ''}`}
                    >
                      <span>#{tag}</span>
                      <span className="news-tag-count">{count}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          )}
        </div>

        <div className="news-status-bar">
          <span aria-live="polite">
            {t(copy.showingCount)
              .replace('{shown}', String(visibleItems.length))
              .replace('{total}', String(filteredItems.length))}
          </span>

          {hasActiveFilters && (
            <button type="button" onClick={resetAllFilters} className="news-reset-btn">
              <X size={13} aria-hidden="true" />
              <span>{t(copy.clearFilters)}</span>
            </button>
          )}
        </div>

        {filteredItems.length === 0 ? (
          <div className="portfolio-feed-card text-center">
            <p className="mb-4 text-[var(--cd-fg2)]">{t(copy.empty)}</p>
            <button type="button" onClick={resetAllFilters} className="cd-btn-ghost text-sm">
              {t(copy.clearFilters)}
            </button>
          </div>
        ) : (
          <>
            <div className="space-y-6">
              {visibleItems.map((item) => (
                <article
                  key={item.id}
                  id={item.id}
                  className="portfolio-feed-card scroll-mt-24"
                >
                  <div className="mb-3 flex flex-wrap items-center gap-4 text-sm text-[var(--cd-fg3)]">
                    <time dateTime={item.date} className="flex items-center gap-1">
                      <Calendar size={14} />
                      {new Date(item.date).toLocaleDateString(locale, {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                        timeZone: 'UTC',
                      })}
                    </time>
                    <span
                      className="rounded-full px-2.5 py-0.5 text-xs font-medium"
                      style={{ background: 'var(--cd-elev)', color: 'var(--cd-accent)' }}
                    >
                      {t(newsCategoryLabels[item.category])}
                    </span>
                    <span>{item.source}</span>
                  </div>

                  <a href={item.url} target="_blank" rel="noopener noreferrer" className="group">
                    <h2 className="mb-3 inline-flex items-start gap-1 text-xl font-semibold transition-colors group-hover:text-[var(--cd-accent)]">
                      {item.headline}
                      <ArrowUpRight size={18} className="mt-1 shrink-0 opacity-60" />
                    </h2>
                  </a>

                  <p className="mb-4 text-[var(--cd-fg2)]">
                    <span className="text-sm text-[var(--cd-fg3)]">{t(copy.aiComment)}</span>{' '}
                    {item.take}
                  </p>

                  <div className="flex items-center justify-between gap-4 max-sm:flex-col max-sm:items-start">
                    <div className="flex flex-wrap gap-2">
                      {(item.tags ?? []).map((tag) => {
                        const active = selectedTags.includes(tag)
                        return (
                          <button
                            key={tag}
                            type="button"
                            dir="ltr"
                            aria-pressed={active}
                            onClick={() => toggleTag(tag)}
                            className={`news-tag-chip${active ? ' is-active' : ''}`}
                          >
                            #{tag}
                          </button>
                        )
                      })}
                    </div>

                    <div className="flex items-center gap-4 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          void handleCopyLink(item.id)
                        }}
                        aria-label={`${t(copy.copyLink)}: ${item.headline}`}
                        className="inline-flex items-center gap-1 text-sm text-[var(--cd-fg3)] transition-colors hover:text-[var(--cd-accent)]"
                      >
                        {copiedId === item.id ? (
                          <>
                            <Check size={14} aria-hidden="true" />
                            <span>{t(copy.copiedLink)}</span>
                          </>
                        ) : (
                          <>
                            <Link2 size={14} aria-hidden="true" />
                            <span>{t(copy.copyLink)}</span>
                          </>
                        )}
                      </button>
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-[var(--cd-accent)] shrink-0"
                      >
                        {t(copy.readSource)}
                        <ArrowUpRight size={16} />
                      </a>
                    </div>
                  </div>
                </article>
              ))}
            </div>

            {remainingCount > 0 && (
              <div className="mt-8 flex justify-center">
                <button
                  type="button"
                  onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                  className="rounded-full border border-[var(--cd-b1)] bg-[var(--cd-surf)] px-6 py-2.5 text-sm font-medium text-[var(--cd-fg1)] transition-colors hover:border-[var(--cd-accent)] hover:text-[var(--cd-accent)]"
                >
                  {t(copy.showMore).replace('{count}', String(remainingCount))}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </main>
  )
}
