'use client'

import { createContext, Suspense, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { useSearchParams } from 'next/navigation'
import { readHistoryStateForUpdate } from './history-state'
import {
  getDirection,
  LANGUAGE_COOKIE,
  LANGUAGE_QUERY_PARAM,
  LANGUAGE_STORAGE_KEY,
  languageOptions,
  parseQueryLanguage,
  resolveInitialLanguage,
  translateValue,
  type Language,
  type TranslationMap,
} from '@/lib/i18n-config'

export type { Language, TranslationMap } from '@/lib/i18n-config'
export { languageOptions, isLanguage } from '@/lib/i18n-config'

interface I18nContextType {
  lang: Language
  setLanguage: (lang: Language) => void
  toggleLang: () => void
  t: (copy: TranslationMap | string, de?: string) => string
}

const I18nContext = createContext<I18nContextType | undefined>(undefined)

function readLocalStorageLanguage(): string | null {
  try {
    return window.localStorage.getItem(LANGUAGE_STORAGE_KEY)
  } catch {
    return null
  }
}

function readCookieLanguage(): string | null {
  try {
    const prefix = `${LANGUAGE_COOKIE}=`
    const match = document.cookie
      .split(';')
      .map((part) => part.trim())
      .find((part) => part.startsWith(prefix))
    return match ? match.slice(prefix.length) : null
  } catch {
    return null
  }
}

function writeStoredLanguage(nextLang: Language): void {
  try {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, nextLang)
  } catch {
    // Ignore SecurityError / QuotaExceededError; React state holds the active language.
  }
}

function clearLanguageQueryParam(): void {
  if (typeof window === 'undefined') return
  try {
    const params = new URLSearchParams(window.location.search)
    if (!params.has(LANGUAGE_QUERY_PARAM)) return
    params.delete(LANGUAGE_QUERY_PARAM)
    const search = params.toString()
    const nextUrl = `${window.location.pathname}${search ? `?${search}` : ''}${window.location.hash}`
    window.history.replaceState(readHistoryStateForUpdate(), '', nextUrl)
  } catch {
    // Ignore restricted history environments.
  }
}

function writeLanguageCookie(nextLang: Language): void {
  try {
    document.cookie = `${LANGUAGE_COOKIE}=${nextLang}; path=/; max-age=31536000; samesite=lax`
  } catch {
    // Ignore SecurityError when cookies are disabled or blocked.
  }
}

function QueryLanguageSync({ onLanguageChange }: { onLanguageChange: (lang: Language) => void }) {
  const searchParams = useSearchParams()
  const queryLanguage = parseQueryLanguage(searchParams.toString())

  useEffect(() => {
    // A pending router render can still carry the locale just removed by the selector.
    if (queryLanguage && queryLanguage === parseQueryLanguage(window.location.search)) {
      onLanguageChange(queryLanguage)
    }
  }, [onLanguageChange, queryLanguage])

  return null
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Language>('en')
  const [restored, setRestored] = useState(false)

  const applyQueryLanguage = useCallback((nextLang: Language) => {
    writeStoredLanguage(nextLang)
    setLang(nextLang)
  }, [])

  useEffect(() => {
    const { lang: initialLang, fromQuery } = resolveInitialLanguage({
      search: window.location.search,
      stored: readLocalStorageLanguage(),
      cookie: readCookieLanguage(),
    })
    if (fromQuery) {
      writeStoredLanguage(initialLang)
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- URL search and storage are unavailable during static-export build, so the initial render must default to 'en' and we hydrate the resolved language on mount.
    if (initialLang !== 'en') setLang(initialLang)
    // Batched with setLang above, so the sync effect below first runs with the restored language.
    setRestored(true)
  }, [])

  useEffect(() => {
    // Before the saved language is restored, `lang` is only the build-time default.
    // Writing it here would undo the pre-paint script in layout.tsx and show a saved
    // RTL language as LTR until the next render.
    if (!restored) return
    document.documentElement.lang = lang
    document.documentElement.dir = getDirection(lang)
    writeLanguageCookie(lang)
  }, [lang, restored])

  const setLanguage = (nextLang: Language) => {
    setLang(nextLang)
    writeStoredLanguage(nextLang)
    clearLanguageQueryParam()
  }

  const toggleLang = () => {
    const index = languageOptions.findIndex(({ code }) => code === lang)
    const nextLang = languageOptions[(index + 1) % languageOptions.length].code
    setLanguage(nextLang)
  }

  const t = (copy: TranslationMap | string, de?: string) => translateValue(lang, copy, de)

  return (
    <I18nContext.Provider value={{ lang, setLanguage, toggleLang, t }}>
      <Suspense fallback={null}>
        <QueryLanguageSync onLanguageChange={applyQueryLanguage} />
      </Suspense>
      {children}
    </I18nContext.Provider>
  )
}

export function useI18n() {
  const context = useContext(I18nContext)
  if (!context) throw new Error('useI18n must be used within I18nProvider')
  return context
}
