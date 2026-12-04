'use client'

import { useCallback, useEffect, useLayoutEffect, useSyncExternalStore } from 'react'
import { usePathname } from 'next/navigation'
import { readHistoryStateForUpdate } from './history-state'
import {
  PORTFOLIO_VIEW_STORAGE_KEY,
  buildHomeHref,
  isHomePathname,
  resolvePortfolioView,
  type PortfolioView,
} from './portfolio-view-logic'

export {
  PORTFOLIO_VIEW_STORAGE_KEY,
  buildHomeHref,
  isHomePathname,
  resolvePortfolioView,
  type PortfolioView,
}

let currentView: PortfolioView = 'concise'
const listeners = new Set<() => void>()

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect

function emit() {
  for (const listener of listeners) listener()
}

function buildCustomHistoryState(portfolioView: PortfolioView): Record<string, unknown> {
  return { ...readHistoryStateForUpdate(), portfolioView }
}

function readStoredView(storage?: Pick<Storage, 'getItem'> | null): PortfolioView | null {
  try {
    const target = storage ?? (typeof window !== 'undefined' ? window.sessionStorage : null)
    const raw = target?.getItem(PORTFOLIO_VIEW_STORAGE_KEY)
    return raw === 'full' || raw === 'concise' ? raw : null
  } catch {
    return null
  }
}

function writeStoredView(next: PortfolioView, storage?: Pick<Storage, 'setItem' | 'removeItem'> | null) {
  try {
    const target = storage ?? (typeof window !== 'undefined' ? window.sessionStorage : null)
    if (!target) return
    if (next === 'full') {
      target.setItem(PORTFOLIO_VIEW_STORAGE_KEY, 'full')
    } else {
      target.removeItem(PORTFOLIO_VIEW_STORAGE_KEY)
    }
  } catch {
    // Ignore restricted sessionStorage environments.
  }
}

function syncFromLocation() {
  if (typeof window === 'undefined') return
  const pathname = window.location.pathname
  const search = window.location.search
  const params = new URLSearchParams(search)
  const explicit = params.get('view')
  const storedView = readStoredView()
  const historyState =
    window.history.state && typeof window.history.state === 'object'
      ? (window.history.state as Record<string, unknown>)
      : null

  const next = resolvePortfolioView({
    pathname,
    search,
    hash: window.location.hash,
    historyView: historyState?.portfolioView,
    storedView,
    fallbackView: currentView,
  })

  const onHome = isHomePathname(pathname)
  if (onHome || explicit === 'full' || explicit === 'concise') {
    writeStoredView(next)
  }

  if (onHome) {
    const url = new URL(window.location.href)
    if (next === 'full' && explicit !== 'full') {
      url.searchParams.set('view', 'full')
    } else if (explicit === 'concise') {
      url.searchParams.delete('view')
    }
    const nextHref = `${url.pathname}${url.search}${url.hash}`
    const currentHref = `${window.location.pathname}${window.location.search}${window.location.hash}`
    if (nextHref !== currentHref || historyState?.portfolioView !== next) {
      const nextState = buildCustomHistoryState(next)
      window.history.replaceState(nextState, '', nextHref)
    }
  }

  if (currentView !== next) {
    currentView = next
    emit()
  }
}

/** Switch at the top of the selected view unless a destination section is supplied. */
export function setPortfolioView(next: PortfolioView, updateUrl = true, hash = '') {
  const previousView = currentView
  writeStoredView(next)
  if (currentView !== next) {
    currentView = next
    emit()
  }
  if (updateUrl && typeof window !== 'undefined') {
    const url = new URL(window.location.href)
    const prevSearch = url.search
    const prevHash = url.hash
    url.hash = hash
    if (next === 'full') {
      url.searchParams.set('view', 'full')
    } else {
      url.searchParams.delete('view')
    }
    const baseState =
      window.history.state && typeof window.history.state === 'object'
        ? (window.history.state as Record<string, unknown>)
        : null
    const nextState = buildCustomHistoryState(next)
    if (url.search !== prevSearch) {
      if (isHomePathname(url.pathname) && baseState?.portfolioView !== previousView) {
        window.history.replaceState(
          buildCustomHistoryState(previousView),
          '',
          `${url.pathname}${prevSearch}${prevHash}`,
        )
      }
      window.history.pushState(nextState, '', `${url.pathname}${url.search}${url.hash}`)
    } else {
      window.history.replaceState(nextState, '', `${url.pathname}${url.search}${url.hash}`)
    }
  }
}

function subscribe(listener: () => void) {
  if (listeners.size === 0 && typeof window !== 'undefined') {
    window.addEventListener('popstate', syncFromLocation)
    window.addEventListener('hashchange', syncFromLocation)
  }
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
    if (listeners.size === 0 && typeof window !== 'undefined') {
      window.removeEventListener('popstate', syncFromLocation)
      window.removeEventListener('hashchange', syncFromLocation)
    }
  }
}

function getSnapshot(): PortfolioView {
  return currentView
}

function getServerSnapshot(): PortfolioView {
  return 'concise'
}

export function usePortfolioView() {
  const pathname = usePathname()
  const view = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)

  useIsomorphicLayoutEffect(() => {
    syncFromLocation()
  }, [pathname])

  const setView = useCallback((next: PortfolioView) => {
    setPortfolioView(next, true)
  }, [])

  const toggleView = useCallback(() => {
    setPortfolioView(currentView === 'full' ? 'concise' : 'full', true)
  }, [])

  return { view, setView, toggleView }
}

/**
 * Returns the homepage href (`/` vs `/?view=full`, with optional `#section`) matching
 * the visitor's active portfolio mode. Renders `/` during static SSR export so
 * crawlable HTML stays canonical.
 */
export function useHomeHref(hash = ''): string {
  const { view } = usePortfolioView()
  return buildHomeHref(view, hash)
}
