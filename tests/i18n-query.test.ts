import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, it } from 'node:test'
import vm from 'node:vm'

import {
  LANGUAGE_QUERY_PARAM,
  languageOptions,
  parseQueryLanguage,
  resolveInitialLanguage,
} from '@/lib/i18n-config'

const ROOT = path.resolve(import.meta.dirname, '..')

function extractPrePaintScript(): string {
  const layoutSource = readFileSync(path.join(ROOT, 'src/app/layout.tsx'), 'utf8')
  const match = layoutSource.match(/__html:\s*(`[^`]*`)/)
  assert.ok(match, 'Expected inline pre-paint script __html template literal in src/app/layout.tsx')
  assert.equal(match[1].includes('${'), false, 'Pre-paint script must remain a static literal')
  return vm.runInNewContext(match[1]) as string
}

function runPrePaintScript(options: {
  search?: string
  stored?: Record<string, string>
  cookie?: string
  throwOnStorageWrite?: boolean
}) {
  const script = extractPrePaintScript()
  const store = new Map<string, string>(Object.entries(options.stored ?? {}))
  const attrs = new Map<string, string>()
  const docEl = {
    lang: 'en',
    dir: 'ltr',
    style: { colorScheme: '' },
    setAttribute(name: string, value: string) {
      attrs.set(name, value)
    },
  }
  const localStorage = {
    getItem(key: string) {
      return store.has(key) ? (store.get(key) ?? null) : null
    },
    setItem(key: string, value: string) {
      if (options.throwOnStorageWrite) {
        throw new Error('SecurityError')
      }
      store.set(key, String(value))
    },
  }
  const context = {
    URLSearchParams,
    localStorage,
    document: {
      documentElement: docEl,
      cookie: options.cookie ?? '',
    },
    window: {
      location: { search: options.search ?? '' },
      matchMedia: () => ({ matches: false }),
    },
  }
  vm.runInNewContext(script, context)
  return { lang: docEl.lang, dir: docEl.dir, storedLang: store.get('language') ?? null }
}

describe('parseQueryLanguage', () => {
  it('exports the canonical lang query parameter name', () => {
    assert.equal(LANGUAGE_QUERY_PARAM, 'lang')
  })

  it('parses all five supported locales', () => {
    for (const { code } of languageOptions) {
      assert.equal(parseQueryLanguage(`?lang=${code}`), code)
    }
  })

  it('normalizes uppercase and surrounding whitespace', () => {
    assert.equal(parseQueryLanguage('?lang=DE'), 'de')
    assert.equal(parseQueryLanguage('?lang=%20ar%20'), 'ar')
    assert.equal(parseQueryLanguage('?lang=+Fr+'), 'fr')
  })

  it('reads lang alongside other query parameters', () => {
    assert.equal(parseQueryLanguage('?view=full&lang=de'), 'de')
    assert.equal(parseQueryLanguage('?lang=es&view=full#projects'), 'es')
  })

  it('returns null when missing or invalid', () => {
    assert.equal(parseQueryLanguage(undefined), null)
    assert.equal(parseQueryLanguage(null), null)
    assert.equal(parseQueryLanguage(''), null)
    assert.equal(parseQueryLanguage('?view=full'), null)
    assert.equal(parseQueryLanguage('?lang='), null)
    assert.equal(parseQueryLanguage('?lang=%20%20'), null)
    assert.equal(parseQueryLanguage('?lang=it'), null)
    assert.equal(parseQueryLanguage('?lang=__proto__'), null)
    assert.equal(parseQueryLanguage('?lang=de-AT'), null)
  })
})

describe('resolveInitialLanguage', () => {
  it('gives valid ?lang= precedence over stored and cookie values', () => {
    assert.deepEqual(
      resolveInitialLanguage({ search: '?lang=de', stored: 'fr', cookie: 'es' }),
      { lang: 'de', fromQuery: true },
    )
    assert.deepEqual(
      resolveInitialLanguage({ search: '?lang=en', stored: 'de', cookie: 'ar' }),
      { lang: 'en', fromQuery: true },
    )
  })

  it('falls back to stored when search is missing or invalid', () => {
    assert.deepEqual(
      resolveInitialLanguage({ search: '?lang=it', stored: 'fr', cookie: 'es' }),
      { lang: 'fr', fromQuery: false },
    )
    assert.deepEqual(
      resolveInitialLanguage({ search: '', stored: 'ar', cookie: 'de' }),
      { lang: 'ar', fromQuery: false },
    )
  })

  it('falls back to cookie when search and stored are invalid or absent', () => {
    assert.deepEqual(
      resolveInitialLanguage({ search: '?lang=xx', stored: 'bad', cookie: 'es' }),
      { lang: 'es', fromQuery: false },
    )
    assert.deepEqual(
      resolveInitialLanguage({ cookie: 'de' }),
      { lang: 'de', fromQuery: false },
    )
  })

  it('defaults to English with fromQuery false when all inputs are absent or invalid', () => {
    assert.deepEqual(resolveInitialLanguage({}), { lang: 'en', fromQuery: false })
    assert.deepEqual(
      resolveInitialLanguage({ search: '?lang=', stored: null, cookie: 'invalid' }),
      { lang: 'en', fromQuery: false },
    )
  })
})

describe('layout.tsx pre-paint language script', () => {
  it('reads window.location.search lang parameter before localStorage', () => {
    const script = extractPrePaintScript()
    const searchIdx = script.indexOf('window.location.search')
    const langParamIdx = script.indexOf("get('lang')")
    const storageGetIdx = script.indexOf("localStorage.getItem('language')")

    assert.ok(searchIdx !== -1, 'Expected pre-paint script to inspect window.location.search')
    assert.ok(langParamIdx !== -1, 'Expected pre-paint script to read the lang query parameter')
    assert.ok(storageGetIdx !== -1, 'Expected pre-paint script to keep localStorage fallback')
    assert.ok(
      searchIdx < storageGetIdx && langParamIdx < storageGetIdx,
      'Expected ?lang= query lookup to execute before localStorage fallback',
    )
  })

  it('applies ?lang= before paint, sets rtl for Arabic, and persists to localStorage', () => {
    const deResult = runPrePaintScript({
      search: '?view=full&lang=DE',
      stored: { language: 'fr' },
    })
    assert.deepEqual(deResult, { lang: 'de', dir: 'ltr', storedLang: 'de' })

    const arResult = runPrePaintScript({
      search: '?lang=%20ar%20',
      stored: { language: 'en' },
    })
    assert.deepEqual(arResult, { lang: 'ar', dir: 'rtl', storedLang: 'ar' })
  })

  it('falls back to localStorage and cookie when ?lang= is missing or invalid', () => {
    const storedFallback = runPrePaintScript({
      search: '?lang=it',
      stored: { language: 'es' },
      cookie: 'language=fr',
    })
    assert.deepEqual(storedFallback, { lang: 'es', dir: 'ltr', storedLang: 'es' })

    const cookieFallback = runPrePaintScript({
      search: '',
      cookie: 'language=ar',
    })
    assert.deepEqual(cookieFallback, { lang: 'ar', dir: 'rtl', storedLang: null })
  })

  it('still applies lang and dir when localStorage.setItem throws', () => {
    const result = runPrePaintScript({
      search: '?lang=ar',
      throwOnStorageWrite: true,
    })
    assert.deepEqual(result, { lang: 'ar', dir: 'rtl', storedLang: null })
  })
})
