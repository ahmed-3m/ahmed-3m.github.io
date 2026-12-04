'use client'

import type { CSSProperties, FormEvent, MouseEvent, ReactNode } from 'react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowUp, ChevronRight, RotateCcw, Square, X } from 'lucide-react'
import { usePathname, useRouter } from 'next/navigation'
import { trackEvent } from '@/lib/analytics'
import { useI18n } from '@/lib/i18n'
import { translateValue, type Language } from '@/lib/i18n-config'
import { CHAT_PROXY_URL, MAX_USER_TURN_CHARS } from '@/lib/genie/providers'
import { CALENDLY_URL, CV_URL, EMAIL_URL, chatLinkAction, resolveLinkProps } from '@/lib/genie/links'
import { setPortfolioView } from '@/lib/portfolio-view'
import {
  buildFinalMessage,
  chatErrorKind,
  chatErrorMessage,
  decideImmediateReply,
  requestModelReply,
  type ChatMessage,
  type ChatRole,
} from '@/lib/genie/reply'
import { markdownToPlainText, parseInlineTokens, type BidiSegment, type InlineToken } from '@/lib/genie/markdown'
import {
  PROMPTS,
  PROMPT_LIBRARY,
  GENIE_VIEWPORT_SECTIONS,
  STARTER_PROMPT_IDS,
  LOCAL_REPLIES,
  getLocalReply,
  getStarterPrompts,
  pickFollowUpIds,
  resolveSectionForPathname,
  routeLocally,
  showsHandoff,
  type PromptId,
} from '@/lib/genie/prompts'
import { retrieveKnowledgeChunks } from '@/lib/genie/retriever'
import { CHAT_COPY } from './chatbot-dictionaries'
import GenieTitle from './GenieTitle'
import FrontDeskButton from './FrontDeskButton'

export type { ChatMessage, ChatRole, PromptId }
export {
  PROMPT_LIBRARY,
  PROMPTS,
  STARTER_PROMPT_IDS,
  LOCAL_REPLIES,
  getLocalReply,
  getStarterPrompts,
  pickFollowUpIds,
}

function renderBidiSegments(segments: BidiSegment[], keyPrefix: string): ReactNode[] {
  return segments.map((segment, index) =>
    segment.type === 'bidi' ? (
      <bdi key={`${keyPrefix}-bdi-${index}`} dir="ltr">
        {segment.text}
      </bdi>
    ) : (
      <span key={`${keyPrefix}-txt-${index}`}>{segment.text}</span>
    )
  )
}

function renderInlineTokens(
  tokens: InlineToken[],
  keyPrefix: string,
  onInternalLinkClick?: (href: string, event: MouseEvent<HTMLAnchorElement>) => void
): ReactNode[] {
  return tokens.map((token, index) => {
    const key = `${keyPrefix}-${index}`
    if (token.type === 'text') {
      return <span key={key}>{renderBidiSegments(token.segments, key)}</span>
    }
    if (token.type === 'code') {
      return (
        <code
          key={key}
          dir="ltr"
          style={{
            fontFamily: "var(--font-mono, 'JetBrains Mono', monospace)",
            fontSize: '0.9em',
            padding: '0.05em 0.3em',
            borderRadius: '4px',
            background: 'color-mix(in srgb, var(--cd-surf) 70%, transparent)',
          }}
        >
          {token.text}
        </code>
      )
    }
    if (token.type === 'bold') {
      return <strong key={key}>{renderInlineTokens(token.children, key, onInternalLinkClick)}</strong>
    }
    if (token.type === 'italic') {
      return <em key={key}>{renderInlineTokens(token.children, key, onInternalLinkClick)}</em>
    }
    return (
      <a
        key={key}
        href={token.href}
        target={token.external ? '_blank' : undefined}
        rel={token.external ? 'noopener noreferrer' : undefined}
        onClick={
          !token.external && onInternalLinkClick
            ? (event) => onInternalLinkClick(token.href, event)
            : undefined
        }
        style={{
          color: 'inherit',
          textDecoration: 'underline',
          textUnderlineOffset: '0.18em',
          textDecorationColor: 'color-mix(in srgb, currentColor 55%, transparent)',
        }}
      >
        {renderBidiSegments(token.labelSegments, `${key}-lbl`)}
      </a>
    )
  })
}

function renderMarkdown(
  text: string,
  onInternalLinkClick?: (href: string, event: MouseEvent<HTMLAnchorElement>) => void
): ReactNode {
  const lines = text.split('\n')
  const result: ReactNode[] = []
  const pending: string[] = []
  let keyIndex = 0

  const flushList = () => {
    if (pending.length === 0) return
    const key = `ul-${keyIndex++}`
    result.push(
      <ul key={key} style={{ paddingInlineStart: '1.1em', margin: '0.25em 0', listStyleType: 'disc' }}>
        {pending.map((item, index) => (
          <li key={`${key}-${index}`} style={{ margin: '0.1em 0' }}>
            {renderInlineTokens(parseInlineTokens(item), `${key}-${index}`, onInternalLinkClick)}
          </li>
        ))}
      </ul>
    )
    pending.length = 0
  }

  for (const [index, line] of lines.entries()) {
    const heading = line.match(/^(#{1,3})\s+(.+)/)
    const bullet = line.match(/^[-*]\s+(.+)/)

    if (heading) {
      flushList()
      result.push(
        <span
          key={`h-${index}`}
          style={{ display: 'block', fontWeight: 600, marginTop: '0.5em', marginBottom: '0.1em' }}
        >
          {renderInlineTokens(parseInlineTokens(heading[2]), `h-${index}`, onInternalLinkClick)}
        </span>
      )
    } else if (bullet) {
      pending.push(bullet[1])
    } else {
      flushList()
      if (!line.trim()) {
        if (result.length > 0) result.push(<div key={`sp-${index}`} style={{ height: '0.4em' }} />)
      } else {
        result.push(
          <span key={`l-${index}`} style={{ display: 'block' }}>
            {renderInlineTokens(parseInlineTokens(line), `l-${index}`, onInternalLinkClick)}
          </span>
        )
      }
    }
  }

  flushList()
  return <>{result}</>
}

function useCurrentSection() {
  const pathname = usePathname()
  const routeSection = resolveSectionForPathname(pathname)
  const [section, setSection] = useState('hero')

  useEffect(() => {
    if (routeSection) return
    const sections = GENIE_VIEWPORT_SECTIONS

    const pickFromViewport = () => {
      let best = 'hero'
      let bestDistance = Number.POSITIVE_INFINITY

      for (const id of sections) {
        const element = document.getElementById(id)
        if (!element) continue
        const rect = element.getBoundingClientRect()
        const distance = Math.abs(rect.top - 140)
        if (rect.bottom > 120 && distance < bestDistance) {
          best = id
          bestDistance = distance
        }
      }

      setSection(best)
    }

    pickFromViewport()
    window.addEventListener('hashchange', pickFromViewport)
    window.addEventListener('scroll', pickFromViewport, { passive: true })
    window.addEventListener('resize', pickFromViewport)

    return () => {
      window.removeEventListener('hashchange', pickFromViewport)
      window.removeEventListener('scroll', pickFromViewport)
      window.removeEventListener('resize', pickFromViewport)
    }
  }, [pathname, routeSection])

  return routeSection ?? section
}

const bubbleStyles = {
  assistant: {
    background: 'color-mix(in srgb, var(--cd-elev) 78%, var(--cd-bg) 22%)',
    borderColor: 'var(--cd-b0)',
    color: 'var(--cd-fg1)',
    boxShadow: '0 12px 32px color-mix(in srgb, var(--cd-bg) 32%, transparent)',
  },
  user: {
    background:
      'linear-gradient(135deg, var(--cd-accent) 0%, color-mix(in srgb, var(--cd-accent) 70%, var(--cd-success) 30%) 100%)',
    borderColor: 'var(--cd-b-accent)',
    color: 'var(--cd-bg)',
    boxShadow: '0 12px 32px color-mix(in srgb, var(--cd-bg) 32%, transparent)',
  },
} satisfies Record<ChatRole, CSSProperties>

function SuggestedQuestions({ label, prompts, labelForPrompt, onSelect }: {
  label: string
  prompts: PromptId[]
  labelForPrompt: (id: PromptId) => string
  onSelect: (id: PromptId) => void
}) {
  return (
    <div role="group" aria-label={label} className="space-y-2">
      <p aria-hidden="true" className="text-xs font-semibold text-[var(--cd-fg2)]">{label}</p>
      <ul className="grid list-none gap-2 p-0">
        {prompts.map((id) => (
          <li key={id}>
            <button
              type="button"
              onClick={() => onSelect(id)}
              className="flex min-h-11 w-full items-center justify-between gap-3 rounded-xl border border-[var(--cd-b1)] bg-[var(--cd-surf)] px-3 py-2 text-start text-sm leading-5 text-[var(--cd-fg1)] hover:border-[var(--cd-accent)]"
            >
              <span className="min-w-0 break-words">{labelForPrompt(id)}</span>
              <ChevronRight aria-hidden="true" size={14} className="shrink-0 text-[var(--cd-fg2)] rtl:rotate-180" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

const handoffChipClass =
  'inline-flex min-h-11 items-center rounded-full border border-[var(--cd-b1)] bg-[var(--cd-surf)] px-3 text-sm leading-5 text-[var(--cd-fg1)] hover:border-[var(--cd-accent)]'

/** Same-site CV path in the browser (`/cv.pdf`), so local builds don't link to production. */
const CV_HREF = resolveLinkProps(CV_URL)?.href ?? CV_URL

/** Direct ways to reach Ahmed, shown under contact, CV and hiring answers. */
function HandoffRow() {
  const { t } = useI18n()
  return (
    <ul role="list" aria-label={t(CHAT_COPY.handoff)} className="flex list-none flex-wrap gap-2 p-0">
      <li>
        <a href={CV_HREF} target="_blank" rel="noopener noreferrer" className={handoffChipClass}>
          {t(CHAT_COPY.handoffCv)}
        </a>
      </li>
      <li>
        <a href={CALENDLY_URL} target="_blank" rel="noopener noreferrer" className={handoffChipClass}>
          {t(CHAT_COPY.handoffCall)}
        </a>
      </li>
      <li>
        <FrontDeskButton className={handoffChipClass} label={CHAT_COPY.handoffVoice} />
      </li>
      <li>
        <a href={EMAIL_URL} className={handoffChipClass}>
          {t(CHAT_COPY.handoffEmail)}
        </a>
      </li>
    </ul>
  )
}

/** Scrolls to `#id` once it is rendered (a view switch renders it a frame or two later). */
function scrollWhenReady(id: string, framesLeft = 30) {
  const element = document.getElementById(id)
  if (element) {
    element.scrollIntoView()
  } else if (framesLeft > 0) {
    requestAnimationFrame(() => scrollWhenReady(id, framesLeft - 1))
  }
}

/**
 * Moves to `#id` on the current page. The fragment is set and announced first, so
 * page code that reacts to it runs (the mergeproof playground opens its <details>).
 */
function goToSection(id: string) {
  const oldURL = window.location.href
  window.history.replaceState(
    window.history.state,
    '',
    `${window.location.pathname}${window.location.search}#${id}`
  )
  window.dispatchEvent(new HashChangeEvent('hashchange', { oldURL, newURL: window.location.href }))
  scrollWhenReady(id)
}

/** The privacy section about the chat, linked from the AI notice under the input. */
const PRIVACY_CHAT_HREF = '/privacy/#chat-assistant'

function LoadingDots({ label }: { label: string }) {
  return (
    <div
      role="status"
      className="inline-flex items-center gap-1 rounded-2xl border px-3 py-2"
      style={bubbleStyles.assistant}
      aria-label={label}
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
  )
}

type ChatBotPanelProps = {
  /** Whether the shell's dialog wrapper is open. */
  isOpen: boolean
  /** Closes the panel in the shell (Escape, close button, overlay). */
  onClose: () => void
  /** Records the first deliberate use of a hover-opened chat. */
  onSend: () => void
}

/**
 * Heavy chatbot internals — dictionaries, streaming client, provider fallbacks and
 * the full panel UI. Loaded lazily by ChatBot.tsx; stays mounted after the first
 * load so the conversation survives closing and reopening the panel.
 */
export default function ChatBotPanel({ isOpen, onClose, onSend }: ChatBotPanelProps) {
  const { lang, t } = useI18n()
  const pathname = usePathname()
  const router = useRouter()
  const [input, setInput] = useState('')
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [isStreaming, setIsStreaming] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const currentSection = useCurrentSection()
  const messagesRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const activeAbortRef = useRef<AbortController | null>(null)
  const stopRequestedRef = useRef(false)

  const starterPrompts = useMemo(() => getStarterPrompts(currentSection), [currentSection])

  useEffect(() => {
    if (!isOpen) return
    const panel = panelRef.current
    closeButtonRef.current?.focus({ preventScroll: true })

    function handleKeyDown(event: KeyboardEvent) {
      // Escape is handled by the shell (ChatBot.tsx) so it works before this
      // lazy chunk arrives; the panel only owns the focus trap.
      if (event.key !== 'Tab') return
      if (!panel) return
      const focusable = panel.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
      if (focusable.length === 0) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]

      if (event.shiftKey) {
        if (document.activeElement === first) {
          event.preventDefault()
          last.focus()
        }
      } else {
        if (document.activeElement === last) {
          event.preventDefault()
          first.focus()
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen])

  // A new reply scrolls to its start, not its end, so it is read from the top;
  // anything else (the visitor's message, the typing dots) scrolls to the bottom.
  const scrolledForRef = useRef('')
  useEffect(() => {
    const container = messagesRef.current
    if (!container) return
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
    const lastIndex = messages.length - 1
    const bottom = container.scrollHeight - container.clientHeight
    if (messages[lastIndex]?.role !== 'assistant') {
      scrolledForRef.current = ''
      container.scrollTo({ top: bottom, behavior })
      return
    }
    // Once when the reply appears and once when it is complete (follow-ups appear).
    const key = `${lastIndex}-${isLoading}`
    if (scrolledForRef.current === key) return
    scrolledForRef.current = key
    const reply = container.querySelector<HTMLElement>(`[data-message-index="${lastIndex}"]`)
    if (!reply) return
    container.scrollTo({ top: Math.min(reply.offsetTop - 12, bottom), behavior })
  }, [messages, isLoading])

  // Read out once per finished reply. The region is emptied first and filled a
  // moment later, so a reply is announced even when its text repeats the last one
  // (a prepared answer arrives in the same render as the question).
  const lastMessage = messages[messages.length - 1]
  const replyAnnouncement =
    !isLoading && lastMessage?.role === 'assistant'
      ? [
          markdownToPlainText(lastMessage.content),
          lastMessage.fallback ? t(CHAT_COPY.fallbackNotice) : '',
          lastMessage.incomplete ? t(CHAT_COPY.incompleteReply) : '',
        ]
          .filter(Boolean)
          .join(' ')
      : ''
  // A failed request rolls back to the earlier transcript (the same message
  // objects), so remembering the announced message keeps an old reply silent.
  const announcerRef = useRef<HTMLDivElement>(null)
  const announcedMessageRef = useRef<ChatMessage | null>(null)
  useEffect(() => {
    const node = announcerRef.current
    if (!node) return
    if (!replyAnnouncement || !lastMessage || announcedMessageRef.current === lastMessage) {
      node.textContent = ''
      return
    }
    node.textContent = ''
    const timer = window.setTimeout(() => {
      announcedMessageRef.current = lastMessage
      node.textContent = replyAnnouncement
    }, 100)
    return () => window.clearTimeout(timer)
  }, [lastMessage, replyAnnouncement])

  useEffect(() => {
    return () => {
      activeAbortRef.current?.abort()
    }
  }, [])

  function labelForPrompt(promptId: PromptId) {
    return translateValue(lang, PROMPTS[promptId])
  }

  function handleStop() {
    if (!isLoading) return
    stopRequestedRef.current = true
    activeAbortRef.current?.abort(new DOMException('Stopped by user', 'AbortError'))
  }

  function handleReset() {
    if (isLoading) return
    setMessages([])
    setInput('')
    setError(null)
    requestAnimationFrame(() => {
      inputRef.current?.focus({ preventScroll: true })
    })
  }

  async function sendMessage(messageText: string, promptId?: PromptId, retry = false) {
    const content = messageText.trim()
    if (!content || isLoading) return
    onSend()

    const nextMessages: ChatMessage[] = retry
      ? messages.slice(0, -1)
      : [...messages, { role: 'user', content }]

    setMessages(nextMessages)
    setInput('')
    setError(null)
    // Fixed event names only: the text a visitor types never goes to analytics.
    if (!retry) trackEvent(promptId ? `genie-suggested-${promptId}` : 'genie-typed-question')

    // Questions asked before this one, so suggestions do not offer them again.
    const earlierQuestions = nextMessages
      .filter((message) => message.role === 'user')
      .slice(0, -1)
      .map((message) => message.content)

    // Suggested questions point to public facts and can answer immediately.
    const proxyUrl = CHAT_PROXY_URL
    const immediate = decideImmediateReply({
      content,
      promptId,
      lang,
      proxyConfigured: Boolean(proxyUrl),
      section: currentSection,
      earlierQuestions,
    })
    if (immediate.kind === 'answer') {
      if (immediate.message.fallback) trackEvent('genie-fallback')
      setMessages((prev) => [...prev, immediate.message])
      return
    }
    if (immediate.kind === 'unavailable' || !proxyUrl) {
      trackEvent('genie-unavailable')
      setError(t(CHAT_COPY.limitedAnswers))
      return
    }

    setIsLoading(true)
    setIsStreaming(false)
    stopRequestedRef.current = false
    const requestAbort = new AbortController()
    activeAbortRef.current = requestAbort
    const transcript = nextMessages.filter((message) => !message.incomplete)
    const lane = routeLocally(content)
    // The Worker composes the prompt from the published prompt file; the site sends only
    // the IDs of the entries it retrieved for this question (spec 007, FR-019).
    const entryIds = retrieveKnowledgeChunks({
      query: content,
      history: transcript.slice(0, -1),
      section: currentSection,
      pathname,
      topK: 4,
    }).map((chunk) => chunk.id)
    const context = { lang: lang as Language, section: currentSection, pathname, entryIds }

    let streamStarted = false

    try {
      const emitDelta = (fullContent: string) => {
        if (!streamStarted) {
          if (!fullContent.trim()) return
          streamStarted = true
          setIsStreaming(true)
          setMessages((prev) => [...prev, { role: 'assistant', content: fullContent }])
          return
        }
        setMessages((prev) =>
          prev.map((message, index) =>
            index === prev.length - 1 && message.role === 'assistant'
              ? { ...message, content: fullContent }
              : message
          )
        )
      }

      const rawReply = await requestModelReply({
        content,
        lang,
        transcript,
        context,
        proxyUrl,
        lane,
        signal: requestAbort.signal,
        onDelta: emitDelta,
        isStopped: () => stopRequestedRef.current,
        onBeforeGroq: () => {
          streamStarted = false
        },
      })

      if (rawReply) {
        const finalMessage = buildFinalMessage({
          reply: rawReply,
          streamed: streamStarted,
          stopped: stopRequestedRef.current,
          question: content,
          section: currentSection,
          earlierQuestions,
        })
        if (finalMessage.fallback) trackEvent('genie-fallback')
        setMessages((prev) => [...(streamStarted ? prev.slice(0, -1) : prev), finalMessage])
      }
    } catch (caughtError) {
      if (stopRequestedRef.current) {
        if (streamStarted) {
          setMessages((prev) =>
            prev.map((message, index) =>
              index === prev.length - 1 && message.role === 'assistant'
                ? { ...message, incomplete: true, followUps: undefined }
                : message
            )
          )
        } else {
          setMessages(messages)
          if (!retry) setInput((current) => current || content)
        }
        return
      }
      // Roll back to the pre-send transcript. On a fresh question, also put the
      // text back in the box (unless the visitor already typed something new),
      // so sending again does not mean retyping it.
      setMessages(messages)
      if (!retry) setInput((current) => current || content)
      console.error('Chat failed across all configured providers:', caughtError)
      const errorKind = chatErrorKind(caughtError)
      trackEvent(`genie-error-${errorKind}`)
      setError(chatErrorMessage(caughtError, lang as Language))
    } finally {
      if (activeAbortRef.current === requestAbort) {
        activeAbortRef.current = null
      }
      stopRequestedRef.current = false
      setIsLoading(false)
      setIsStreaming(false)
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void sendMessage(input)
  }

  function handlePrompt(promptId: PromptId) {
    void sendMessage(labelForPrompt(promptId), promptId)
    requestAnimationFrame(() => {
      inputRef.current?.focus({ preventScroll: true })
    })
  }

  // Same-site links in answers navigate with the client router (or just scroll),
  // so the conversation stays: the panel lives in the root layout.
  function handleInternalLinkClick(href: string, event: MouseEvent<HTMLAnchorElement>) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    const action = chatLinkAction(href, { pathname: window.location.pathname, search: window.location.search })
    if (action.kind === 'default') return
    event.preventDefault()
    onClose()
    if (action.kind === 'route') {
      router.push(action.href)
      return
    }
    if (action.kind === 'view') {
      // The fragment changes with the view, so the page scrolls to it once the new view renders.
      setPortfolioView(action.view, true, action.hash)
      const { hash } = action
      if (hash) requestAnimationFrame(() => scrollWhenReady(hash))
      return
    }
    if (action.hash) goToSection(action.hash)
  }

  return (
    <div ref={panelRef} className="flex h-full flex-col">
      <header
        className="flex shrink-0 items-center justify-between border-b px-4 py-3"
        style={{ borderColor: 'var(--cd-b0)' }}
      >
        <GenieTitle />
        <div className="flex items-center gap-2">
          {messages.length > 0 && !isLoading && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border transition-colors"
              style={{
                borderColor: 'var(--cd-b0)',
                background: 'color-mix(in srgb, var(--cd-surf) 74%, var(--cd-bg) 26%)',
                color: 'var(--cd-fg2)',
              }}
              aria-label={t(CHAT_COPY.newChat)}
              title={t(CHAT_COPY.newChat)}
            >
              <RotateCcw size={16} />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            ref={closeButtonRef}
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
        </div>
      </header>

      <div
        ref={messagesRef}
        role="log"
        // Streaming text is not read out piece by piece; the status region below
        // announces each finished reply once.
        aria-live="off"
        className="relative flex-1 space-y-3 overflow-y-auto px-4 py-4"
      >
        {messages.length === 0 ? (
          <div className="space-y-4">
            <div
              className="max-w-[92%] rounded-2xl border px-3 py-3 text-sm leading-6"
              style={bubbleStyles.assistant}
            >
              {t(CHAT_COPY.welcome)}
            </div>
            <SuggestedQuestions
              label={t(CHAT_COPY.suggestions)}
              prompts={starterPrompts}
              labelForPrompt={labelForPrompt}
              onSelect={handlePrompt}
            />
          </div>
        ) : (
          messages.map((message, index) => {
            const isLastAssistant =
              message.role === 'assistant' &&
              !messages.slice(index + 1).some((item) => item.role === 'assistant')

            return (
              <div key={`${message.role}-${index}`} data-message-index={index} className="space-y-2">
                <div className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[88%] min-w-0 break-words rounded-2xl border px-3 py-2.5 text-sm leading-6${
                      message.role === 'user' ? ' whitespace-pre-wrap' : ''
                    }`}
                    style={bubbleStyles[message.role]}
                    // Each bubble takes its direction from its own text, so an Arabic
                    // answer reads right to left on an English page and vice versa.
                    dir="auto"
                  >
                    {message.role === 'assistant'
                      ? renderMarkdown(message.content, handleInternalLinkClick)
                      : message.content}
                  </div>
                </div>

                {message.fallback && (
                  <p className="max-w-[88%] text-xs leading-5" style={{ color: 'var(--cd-fg3)' }}>
                    {t(CHAT_COPY.fallbackNotice)}
                  </p>
                )}

                {message.role === 'assistant' &&
                  !message.incomplete &&
                  !(isLoading && index === messages.length - 1) &&
                  index > 0 &&
                  showsHandoff(messages[index - 1].content) && <HandoffRow />}

                {message.incomplete && (
                  <div className="flex flex-wrap items-center gap-2 text-xs" style={{ color: 'var(--cd-warn)' }}>
                    <span>{t(CHAT_COPY.incompleteReply)}</span>
                    {index === messages.length - 1 && !isLoading && (
                      <button
                        type="button"
                        className="rounded-md px-2 py-1 underline"
                        onClick={() => void sendMessage(messages[index - 1].content, undefined, true)}
                      >
                        {t(CHAT_COPY.retryReply)}
                      </button>
                    )}
                  </div>
                )}

                {isLastAssistant && !isLoading && message.followUps && message.followUps.length > 0 && (
                  <SuggestedQuestions
                    label={t(CHAT_COPY.followUps)}
                    prompts={message.followUps}
                    labelForPrompt={labelForPrompt}
                    onSelect={handlePrompt}
                  />
                )}
              </div>
            )
          })
        )}

        {isLoading && !isStreaming && (
          <div className="flex justify-start">
            <LoadingDots label={t(CHAT_COPY.typing)} />
          </div>
        )}
      </div>

      <div className="border-t px-4 pb-4 pt-3" style={{ borderColor: 'var(--cd-b0)' }}>
        {error && (
          <p role="alert" className="mb-3 text-xs leading-5" style={{ color: 'var(--cd-warn)' }}>
            {error}
          </p>
        )}
        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          <input
            ref={inputRef}
            value={input}
            onChange={(event) => setInput(event.target.value)}
            maxLength={MAX_USER_TURN_CHARS}
            placeholder={t(CHAT_COPY.placeholder)}
            className="h-12 min-w-0 flex-1 rounded-2xl border px-4 text-base transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--cd-accent)] md:text-sm"
            style={{
              borderColor: 'var(--cd-b0)',
              background: 'color-mix(in srgb, var(--cd-surf) 70%, var(--cd-bg) 30%)',
              color: 'var(--cd-fg1)',
            }}
            aria-label={t(CHAT_COPY.dialogLabel)}
          />
          {isLoading ? (
            <button
              type="button"
              onClick={handleStop}
              className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border transition-colors"
              style={{
                borderColor: 'var(--cd-b1)',
                background: 'var(--cd-surf)',
                color: 'var(--cd-fg1)',
              }}
              aria-label={t(CHAT_COPY.stopGenerating)}
              title={t(CHAT_COPY.stopGenerating)}
            >
              <Square size={15} fill="currentColor" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={!input.trim()}
              className="inline-flex h-12 w-12 items-center justify-center rounded-2xl transition-all disabled:cursor-not-allowed disabled:opacity-50"
              style={{
                background: 'var(--cd-accent)',
                color: 'var(--cd-bg)',
                boxShadow: '0 12px 30px color-mix(in srgb, var(--cd-accent) 28%, transparent)',
              }}
              aria-label={t(CHAT_COPY.send)}
            >
              <ArrowUp size={17} />
            </button>
          )}
        </form>
        <p className="mt-2 text-xs leading-5" style={{ color: 'var(--cd-fg2)' }}>
          {t(CHAT_COPY.aiNotice)}{' '}
          <a
            href={PRIVACY_CHAT_HREF}
            onClick={(event) => handleInternalLinkClick(PRIVACY_CHAT_HREF, event)}
            className="underline underline-offset-2"
          >
            {t(CHAT_COPY.privacyLink)}
          </a>
        </p>
      </div>
      <div ref={announcerRef} role="status" className="sr-only" />
    </div>
  )
}
