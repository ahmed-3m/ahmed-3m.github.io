'use client'

import type { CSSProperties } from 'react'
import dynamic from 'next/dynamic'
import { useCallback, useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { trackEvent } from '@/lib/analytics'
import { useI18n } from '@/lib/i18n'
import { CHAT_COPY } from './chatbot-dictionaries'
import GenieOpening from './GenieOpening'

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

function GenieMark() {
  return (
    <span className="genie-mark" dir="ltr" aria-hidden="true">
      <span className="genie-orbit genie-orbit-cyan" />
      <span className="genie-orbit genie-orbit-gold" />
      <span className="genie-orb-core" />
      <span className="genie-focus-frame" />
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
        className="flex items-center justify-between border-b px-4 py-4"
        style={{ borderColor: 'var(--cd-b0)' }}
      >
        <h2 className="text-sm font-semibold tracking-[0.02em]" style={{ color: 'var(--cd-fg1)' }}>
          {t(CHAT_COPY.title)}
        </h2>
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
  const { t } = useI18n()
  const [isOpen, setIsOpen] = useState(false)
  const [isPanelRequested, setIsPanelRequested] = useState(false)
  const launcherRef = useRef<HTMLButtonElement>(null)
  const dialogRef = useRef<HTMLDivElement>(null)
  const wasOpenRef = useRef(false)
  const restoreFocusRef = useRef(true)

  const requestPanel = useCallback(() => {
    setIsPanelRequested(true)
  }, [])

  // Escape closes the dialog even while the lazy chunk is still loading, so the
  // panel only has to own the focus trap.
  useEffect(() => {
    if (!isOpen) return
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      // A modal dialog opened from the chat (the voice-demo consent) closes first.
      if (isModalDialogOpen()) return
      event.preventDefault()
      restoreFocusRef.current = true
      setIsOpen(false)
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen])

  // Dismiss on outside pointerdown (capture phase) so inside drags/selections
  // and prompt chips that unmount on click stay open, and launcher clicks toggle once.
  useEffect(() => {
    if (!isOpen) return
    function handlePointerDown(event: PointerEvent) {
      if (event.pointerType === 'mouse' && event.button !== 0) return
      const target = event.target
      if (!(target instanceof Node)) return
      // The voice-demo consent dialog is portaled to <body>; clicks in it are not "outside".
      if (isModalDialogOpen()) return
      if (dialogRef.current?.contains(target) || launcherRef.current?.contains(target)) return
      restoreFocusRef.current = false
      setIsOpen(false)
    }
    document.addEventListener('pointerdown', handlePointerDown, true)
    return () => document.removeEventListener('pointerdown', handlePointerDown, true)
  }, [isOpen])

  // Return focus to the launcher when closed via Escape or close button — not on outside clicks.
  useEffect(() => {
    if (isOpen) {
      wasOpenRef.current = true
      restoreFocusRef.current = true
      return
    }
    if (!wasOpenRef.current) return
    wasOpenRef.current = false
    if (!restoreFocusRef.current) return
    launcherRef.current?.focus({ preventScroll: true })
  }, [isOpen])

  const closePanel = useCallback(() => {
    restoreFocusRef.current = true
    setIsOpen(false)
  }, [])

  const shouldRenderPanel = isOpen || isPanelRequested

  return (
    <>
      <div
        ref={dialogRef}
        id="chatbot-dialog"
        className={`genie-dialog fixed bottom-[calc(5.25rem+env(safe-area-inset-bottom))] inset-x-4 z-[9998] transition-opacity duration-200 ease-out motion-reduce:transition-none sm:inset-x-auto sm:bottom-24 sm:end-6 sm:w-[400px] ${
          isOpen ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
        }`}
        aria-hidden={!isOpen}
        tabIndex={-1}
        inert={!isOpen}
      >
        <div
          id="ahmed-chatbot-panel"
          className="flex h-[min(560px,calc(100vh-7rem))] max-h-[calc(100dvh-6.5rem)] flex-col overflow-hidden rounded-[28px] border"
          style={panelStyle}
          role="dialog"
          aria-modal="true"
          aria-label={t(CHAT_COPY.dialogLabel)}
        >
          {shouldRenderPanel ? (
            <ChatBotPanel isOpen={isOpen} onClose={closePanel} />
          ) : (
            <PanelSkeleton onClose={closePanel} />
          )}
        </div>
      </div>

      {isOpen && <GenieOpening launcherRef={launcherRef} dialogRef={dialogRef} />}

      <button
        ref={launcherRef}
        type="button"
        onPointerEnter={requestPanel}
        onFocus={requestPanel}
        onClick={() => {
          requestPanel()
          if (!isOpen) trackEvent('genie-open')
          setIsOpen((value) => !value)
        }}
        className={`genie-launcher group fixed bottom-[max(1rem,env(safe-area-inset-bottom))] end-4 z-[9999] inline-flex h-[3.875rem] items-center overflow-hidden rounded-full border transition-all duration-300 ease-out sm:bottom-6 sm:end-6 sm:h-[4.25rem] ${
          isOpen
            ? 'gap-2 ps-1.5 pe-2'
            : 'gap-0 p-1.5 focus-visible:gap-2 focus-visible:pe-5 [@media(hover:hover)]:hover:-translate-y-0.5 [@media(hover:hover)]:hover:gap-2 [@media(hover:hover)]:hover:pe-5'
        }`}
        aria-expanded={isOpen}
        aria-controls="chatbot-dialog"
        aria-label={isOpen ? t(CHAT_COPY.close) : t(CHAT_COPY.open)}
      >
        <GenieMark />
        <span
          className={`whitespace-nowrap text-sm font-semibold tracking-[0.01em] transition-all duration-300 ${
            isOpen
              ? 'max-w-0 opacity-0'
              : 'max-w-0 opacity-0 group-focus-visible:max-w-32 group-focus-visible:opacity-100 [@media(hover:hover)]:group-hover:max-w-32 [@media(hover:hover)]:group-hover:opacity-100'
          }`}
        >
          {t(CHAT_COPY.open)}
        </span>
        {isOpen && (
          <span className="genie-launcher-close inline-flex h-10 w-10 items-center justify-center rounded-full" aria-hidden="true">
            <X size={20} />
          </span>
        )}
      </button>
    </>
  )
}
