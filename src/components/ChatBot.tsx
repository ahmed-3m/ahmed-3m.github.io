'use client'

import { usePathname } from 'next/navigation'
import { isHomePathname, usePortfolioView } from '@/lib/portfolio-view'

import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react'
import dynamic from 'next/dynamic'
import { useCallback, useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { trackEvent } from '@/lib/analytics'
import { useI18n } from '@/lib/i18n'
import { CHAT_COPY } from './chatbot-dictionaries'
import GenieOpening from './GenieOpening'
import GenieTitle from './GenieTitle'

// The heavy chat internals (dictionaries ×5 locales, SYSTEM_PROMPT, streaming
// client, provider fallbacks, full panel UI) live in ChatBotPanel and are loaded
// lazily, so they never ship in the initial page bundle. This shell stays tiny:
// it keeps the launcher and the `#ahmed-chatbot-panel` wrapper in the
// server-rendered HTML (the daily canary greps for both).
//
// Only types are re-exported here. Value re-exports (`export { PROMPT_LIBRARY }
// from './ChatBotPanel'`) are deliberately absent: they re-introduce a static
// import edge in every route that renders the layout, which pulls a full copy of
// the panel (~40 KB) back into the eager bundle and defeats the split. Import
// those symbols from '@/components/ChatBotPanel' instead.
export type { ChatMessage, ChatRole, PromptId } from './ChatBotPanel'

const ChatBotPanel = dynamic(() => import('./ChatBotPanel'), {
  ssr: false,
  loading: () => <PanelSkeleton />,
})

const panelStyle = {
  background:
    'linear-gradient(180deg, color-mix(in srgb, var(--cd-surf) 92%, var(--cd-bg) 8%) 0%, var(--cd-elev) 100%)',
  borderColor: 'var(--cd-b0)',
  boxShadow: '0 28px 80px rgba(0, 0, 0, 0.24)',
  fontFamily: 'var(--font-body)',
} satisfies CSSProperties

type ChatMode = 'closed' | 'hover' | 'open'

function GenieMark() {
  return (
    <span className="genie-mark" dir="ltr" aria-hidden="true">
      <span className="genie-lamp-coin">
        <span className="genie-lamp" />
        <span className="genie-wisp" />
      </span>
      <span className="genie-sphere-ring genie-sphere-ring-cyan" />
      <span className="genie-sphere-ring genie-sphere-ring-gold" />
    </span>
  )
}

/**
 * Shown inside the panel wrapper until the lazy chunk is ready. Mirrors the
 * panel's header and typing indicator so the open transition never jumps.
 */
function PanelSkeleton({ onClose }: { onClose?: () => void }) {
  const { t } = useI18n()

  return (
    <div className="flex h-full flex-col" aria-busy="true">
      <header
        className="flex shrink-0 items-center justify-between border-b px-4 py-3"
        style={{ borderColor: 'var(--cd-b0)' }}
      >
        <GenieTitle />
        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border transition-colors"
            style={{
              borderColor: 'var(--cd-b0)',
              background: 'color-mix(in srgb, var(--cd-surf) 74%, var(--cd-bg) 26%)',
              color: 'var(--cd-fg2)',
            }}
            aria-label={t(CHAT_COPY.close)}
          >
            <X size={17} />
          </button>
        ) : null}
      </header>

      <div className="flex flex-1 items-center justify-center" aria-hidden="true">
        <div
          className="inline-flex items-center gap-1 rounded-2xl border px-3 py-2"
          style={{
            background: 'color-mix(in srgb, var(--cd-elev) 78%, var(--cd-bg) 22%)',
            borderColor: 'var(--cd-b0)',
          }}
        >
          {[0, 1, 2].map((index) => (
            <span
              key={index}
              className="h-1.5 w-1.5 rounded-full"
              style={{
                background: 'var(--cd-accent)',
                animation: `pulse-dot 1s ease-in-out ${index * 0.15}s infinite`,
              }}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

function isModalDialogOpen() {
  return document.querySelector('dialog[open]') !== null
}

export default function ChatBot() {
  const pathname = usePathname()
  const { view } = usePortfolioView()
  return <GenieChat hidden={isHomePathname(pathname) && view === 'concise'} />
}

function GenieChat({ hidden }: { hidden: boolean }) {
  const { t } = useI18n()
  const [mode, setMode] = useState<ChatMode>('closed')
  const [isPanelRequested, setIsPanelRequested] = useState(false)
  const launcherRef = useRef<HTMLButtonElement>(null)
  const dialogRef = useRef<HTMLDivElement>(null)
  const wasOpenRef = useRef(false)
  const restoreFocusRef = useRef(true)
  const trackedOpen = useRef(false)
  const hoverArmed = useRef(false)
  const hoverTimer = useRef(0)
  if (hidden && mode !== 'closed') setMode('closed')
  const isVisible = !hidden && mode !== 'closed'
  const isOpen = !hidden && mode === 'open'

  const requestPanel = useCallback(() => {
    setIsPanelRequested(true)
  }, [])

  const trackOpen = useCallback(() => {
    if (trackedOpen.current) return
    trackedOpen.current = true
    trackEvent('genie-open')
  }, [])

  const clearHoverTimer = useCallback(() => window.clearTimeout(hoverTimer.current), [])

  useEffect(() => clearHoverTimer, [clearHoverTimer, hidden])

  function scheduleHover(event: ReactPointerEvent<HTMLButtonElement>) {
    if (event.pointerType !== 'mouse' || !hoverArmed.current || mode !== 'closed') return
    clearHoverTimer()
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    hoverTimer.current = window.setTimeout(() => {
      hoverArmed.current = false
      setMode((current) => current === 'closed' ? 'hover' : current)
    }, 350)
  }

  function leaveHover(event: ReactPointerEvent<HTMLElement>) {
    if (event.pointerType !== 'mouse') return
    clearHoverTimer()
    if (mode !== 'hover') return

    // Let the pointer cross the gap from the lamp to the chat.
    hoverTimer.current = window.setTimeout(() => {
      const dialog = dialogRef.current
      if (dialog?.matches(':hover') || launcherRef.current?.matches(':hover') || dialog?.contains(document.activeElement)) return
      restoreFocusRef.current = false
      setMode((current) => current === 'hover' ? 'closed' : current)
    }, 260)
  }

  const closePanel = useCallback(() => {
    hoverArmed.current = false
    clearHoverTimer()
    restoreFocusRef.current = isOpen || Boolean(dialogRef.current?.contains(document.activeElement))
    setMode('closed')
  }, [clearHoverTimer, isOpen])

  // Escape closes the dialog even while the lazy chunk is still loading, so the
  // panel only has to own the focus trap.
  useEffect(() => {
    if (!isVisible) return
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      // A modal dialog opened from the chat (the voice-demo consent) closes first.
      if (isModalDialogOpen()) return
      event.preventDefault()
      closePanel()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [closePanel, isVisible])

  // Dismiss on outside pointerdown (capture phase) so inside drags/selections
  // and prompt chips that unmount on click stay open, and launcher clicks toggle once.
  useEffect(() => {
    if (!isVisible) return
    function handlePointerDown(event: PointerEvent) {
      if (event.pointerType === 'mouse' && event.button !== 0) return
      const target = event.target
      if (!(target instanceof Node)) return
      // The voice-demo consent dialog is portaled to <body>; clicks in it are not "outside".
      if (isModalDialogOpen()) return
      if (dialogRef.current?.contains(target) || launcherRef.current?.contains(target)) return
      hoverArmed.current = false
      clearHoverTimer()
      restoreFocusRef.current = false
      setMode('closed')
    }
    document.addEventListener('pointerdown', handlePointerDown, true)
    return () => document.removeEventListener('pointerdown', handlePointerDown, true)
  }, [clearHoverTimer, isVisible])

  // Return focus to the launcher when closed via Escape or close button — not on outside clicks.
  useEffect(() => {
    if (isVisible) {
      wasOpenRef.current = true
      return
    }
    trackedOpen.current = false
    if (!wasOpenRef.current) return
    wasOpenRef.current = false
    if (!restoreFocusRef.current) return
    launcherRef.current?.focus({ preventScroll: true })
  }, [isVisible])

  const shouldRenderPanel = isVisible || isPanelRequested

  return (
    <>
      {!hidden && <link rel="preload" href="/genie-flight.webp" as="image" fetchPriority="low" media="(prefers-reduced-motion: no-preference)" />}

      <div
        ref={dialogRef}
        id="chatbot-dialog"
        hidden={hidden}
        className={`genie-dialog fixed bottom-[calc(5.25rem+env(safe-area-inset-bottom))] inset-x-4 z-[9998] transition-opacity duration-180 ease-out motion-reduce:transition-none sm:inset-x-auto sm:bottom-24 sm:end-6 sm:w-[400px] ${
          isVisible ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
        }`}
        aria-hidden={!isVisible}
        tabIndex={-1}
        inert={!isVisible}
        onPointerEnter={clearHoverTimer}
        onPointerLeave={leaveHover}
      >
        <div
          id="ahmed-chatbot-panel"
          className="flex h-[min(560px,calc(100vh-7rem))] max-h-[calc(100dvh-6.5rem)] flex-col overflow-hidden rounded-[28px] border"
          style={panelStyle}
          role="dialog"
          aria-modal={isOpen || undefined}
          aria-label={t(CHAT_COPY.dialogLabel)}
        >
          {shouldRenderPanel ? (
            <ChatBotPanel isOpen={isOpen} onClose={closePanel} onSend={trackOpen} />
          ) : (
            <PanelSkeleton onClose={closePanel} />
          )}
        </div>
      </div>

      {isVisible && <GenieOpening launcherRef={launcherRef} dialogRef={dialogRef} />}

      <button
        ref={launcherRef}
        hidden={hidden}
        type="button"
        onPointerEnter={(event) => {
          requestPanel()
          hoverArmed.current = true
          scheduleHover(event)
        }}
        onPointerMove={scheduleHover}
        onPointerLeave={leaveHover}
        onFocus={requestPanel}
        onClick={() => {
          requestPanel()
          clearHoverTimer()
          if (isOpen) {
            closePanel()
            return
          }
          trackOpen()
          hoverArmed.current = false
          setMode('open')
        }}
        className={`${hidden ? 'hidden' : 'inline-flex'} genie-launcher group fixed bottom-[max(1rem,env(safe-area-inset-bottom))] end-4 z-[9999] h-[3.875rem] items-center overflow-hidden rounded-full border p-1.5 transition-all duration-150 ease-out motion-reduce:transition-none sm:bottom-6 sm:end-6 sm:h-[4.25rem] ${
          isOpen
            ? 'gap-0'
            : 'gap-0 focus-visible:gap-2 focus-visible:pe-5 [@media(hover:hover)]:hover:-translate-y-0.5 [@media(hover:hover)]:hover:gap-2 [@media(hover:hover)]:hover:pe-5'
        }`}
        aria-expanded={isVisible}
        aria-controls="chatbot-dialog"
        aria-label={isOpen ? t(CHAT_COPY.close) : t(CHAT_COPY.open)}
      >
        <GenieMark />
        <span
          className={`whitespace-nowrap text-sm font-semibold tracking-[0.01em] transition-all duration-150 motion-reduce:transition-none ${
            isOpen
              ? 'max-w-0 opacity-0'
              : 'max-w-0 opacity-0 group-focus-visible:max-w-32 group-focus-visible:opacity-100 [@media(hover:hover)]:group-hover:max-w-32 [@media(hover:hover)]:group-hover:opacity-100'
          }`}
        >
          {t(CHAT_COPY.open)}
        </span>
        {isOpen && (
          <span className="genie-launcher-close" aria-hidden="true">
            <X size={12} />
          </span>
        )}
      </button>
    </>
  )
}
