import { LANGUAGE_QUERY_PARAM, type Language } from './i18n-config'

export const NEWS_BASE_URL = 'https://ahmed-3m.github.io/news/'

/** Link to a single item, preserving an explicit locale when provided. */
export function buildNewsPermalink(id: string, language?: Language | null): string {
  const query = language ? `?${LANGUAGE_QUERY_PARAM}=${language}` : ''
  return `${NEWS_BASE_URL}${query}#${encodeURIComponent(id)}`
}

/** Decode a URL hash (e.g. "#my-item-id") into a trimmed item id, or null. */
export function parseNewsHashTarget(hash: string | null | undefined): string | null {
  if (!hash) return null
  const raw = hash.startsWith('#') ? hash.slice(1) : hash
  if (!raw) return null
  try {
    const decoded = decodeURIComponent(raw).trim()
    return decoded || null
  } catch {
    return null
  }
}

/**
 * Compute the minimum visibleCount needed so `hashId` (if present in `ids`)
 * is rendered in the DOM, rounded up to a clean `pageSize` boundary.
 */
export function requiredVisibleCountForHash(
  ids: readonly string[],
  hashId: string | null,
  pageSize: number,
  currentVisible: number,
): number {
  if (!hashId || pageSize <= 0) return currentVisible
  const idx = ids.indexOf(hashId)
  if (idx < 0 || idx < currentVisible) return currentVisible
  return Math.ceil((idx + 1) / pageSize) * pageSize
}
