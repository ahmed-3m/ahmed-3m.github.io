export type Language = 'en' | 'de' | 'fr' | 'es' | 'ar'

export type TranslationMap = Record<Language, string>

export const LANGUAGE_STORAGE_KEY = 'language'
export const LANGUAGE_COOKIE = 'language'
export const LANGUAGE_QUERY_PARAM = 'lang'

export const languageOptions: Array<{ code: Language; label: string; short: string }> = [
  { code: 'en', label: 'English', short: 'EN' },
  { code: 'de', label: 'Deutsch', short: 'DE' },
  { code: 'fr', label: 'Français', short: 'FR' },
  { code: 'es', label: 'Español', short: 'ES' },
  { code: 'ar', label: 'العربية', short: 'AR' },
]

export const languageLocale: Record<Language, string> = {
  en: 'en-US',
  de: 'de-DE',
  fr: 'fr-FR',
  es: 'es-ES',
  ar: 'ar',
}

export const languageName: Record<Language, string> = {
  en: 'English',
  de: 'German',
  fr: 'French',
  es: 'Spanish',
  ar: 'Arabic',
}

export function isLanguage(value: string | null | undefined): value is Language {
  return Boolean(value && languageOptions.some(({ code }) => code === value))
}

export function parseQueryLanguage(search: string | null | undefined): Language | null {
  if (!search) return null
  const raw = new URLSearchParams(search).get(LANGUAGE_QUERY_PARAM)
  if (!raw) return null
  const normalized = raw.trim().toLowerCase()
  return isLanguage(normalized) ? normalized : null
}

export function resolveInitialLanguage(options: {
  search?: string | null
  stored?: string | null
  cookie?: string | null
}): { lang: Language; fromQuery: boolean } {
  const queryLang = parseQueryLanguage(options.search)
  if (queryLang) return { lang: queryLang, fromQuery: true }
  if (isLanguage(options.stored)) return { lang: options.stored, fromQuery: false }
  if (isLanguage(options.cookie)) return { lang: options.cookie, fromQuery: false }
  return { lang: 'en', fromQuery: false }
}

export function translateValue(lang: Language, copy: TranslationMap | string, de?: string): string {
  if (typeof copy === 'string') return lang === 'de' && de ? de : copy
  return copy[lang] ?? copy.en
}

export function getDirection(lang: Language): 'ltr' | 'rtl' {
  return lang === 'ar' ? 'rtl' : 'ltr'
}
