#!/usr/bin/env node
/**
 * Formats newly published news delta items into a ready-to-copy LinkedIn /
 * social post draft for $GITHUB_STEP_SUMMARY (zero LLM calls, zero secrets).
 *
 * Usage:
 *   node .github/news/format-social-draft.mjs <delta.json>
 *   node .github/news/format-social-draft.mjs --self-test
 */

import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const NEWS_BASE_URL = 'https://ahmed-3m.github.io/news/'

function getEnglishText(field) {
  if (typeof field === 'string') return field.trim()
  if (field && typeof field === 'object' && typeof field.en === 'string') {
    return field.en.trim()
  }
  return ''
}

function toHashtag(tag) {
  const cleaned = String(tag || '')
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '')
    .split('-')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('')
  return cleaned ? `#${cleaned}` : ''
}

/**
 * Build a Markdown section containing a ready-to-copy social draft for the
 * published delta items. Returns an empty string when there are no items.
 */
export function formatSocialDraftMarkdown(items) {
  if (!Array.isArray(items) || items.length === 0) return ''

  const lead = items[0]
  const leadHeadline = getEnglishText(lead.headline)
  const leadTake = getEnglishText(lead.take)
  const leadPermalink = `${NEWS_BASE_URL}#${encodeURIComponent(lead.id)}`

  const rawTags = []
  for (const item of items) {
    if (Array.isArray(item.tags)) {
      for (const tag of item.tags) {
        const h = toHashtag(tag)
        if (h && !rawTags.includes(h)) rawTags.push(h)
        if (rawTags.length >= 4) break
      }
    }
    if (rawTags.length >= 4) break
  }
  if (!rawTags.includes('#AI')) rawTags.unshift('#AI')
  const hashtags = rawTags.slice(0, 5).join(' ')

  const lines = []
  lines.push('### Ready-to-share social draft')
  lines.push('')
  lines.push('```text')
  if (items.length === 1) {
    lines.push(`${leadHeadline} (${lead.source})`)
    lines.push('')
    lines.push(`AI comment: ${leadTake}`)
    lines.push('')
    lines.push(`Source and details: ${leadPermalink}`)
  } else {
    lines.push(`Today in AI & agentic engineering (${items.length} picks):`)
    lines.push('')
    items.forEach((item, index) => {
      const headline = getEnglishText(item.headline)
      const take = getEnglishText(item.take)
      const permalink = `${NEWS_BASE_URL}#${encodeURIComponent(item.id)}`
      lines.push(`${index + 1}. ${headline} (${item.source})`)
      lines.push(`   AI comment: ${take}`)
      lines.push(`   ${permalink}`)
      if (index < items.length - 1) lines.push('')
    })
    lines.push('')
    lines.push(`Full daily feed + RSS: ${NEWS_BASE_URL}`)
  }
  lines.push('')
  lines.push(hashtags)
  lines.push('```')
  lines.push('')
  return lines.join('\n')
}

function runSelfTest() {
  assert.equal(formatSocialDraftMarkdown([]), '')

  const single = formatSocialDraftMarkdown([
    {
      id: 'agent-eval-harness-2026',
      headline: { en: 'Open Agent Eval Harness v2' },
      source: 'arXiv',
      take: { en: 'Deterministic trace replay catches silent tool-call regressions before deploy.' },
      tags: ['evaluation', 'coding-agents'],
    },
  ])
  assert.match(single, /Open Agent Eval Harness v2 \(arXiv\)/)
  assert.match(single, /https:\/\/ahmed-3m\.github\.io\/news\/#agent-eval-harness-2026/)
  assert.match(single, /#AI #Evaluation #CodingAgents/)
  assert.match(single, /^AI comment: Deterministic trace replay/m)
  assert.doesNotMatch(single, /My take/)

  const multi = formatSocialDraftMarkdown([
    {
      id: 'first-item',
      headline: 'First Headline',
      source: 'Anthropic',
      take: { en: 'Concrete production tradeoff one.' },
      tags: ['mcp'],
    },
    {
      id: 'second-item',
      headline: { en: 'Second Headline' },
      source: 'OpenAI',
      take: { en: 'Concrete evaluation caveat two.' },
      tags: ['guardrails'],
    },
  ])
  assert.match(multi, /Today in AI & agentic engineering \(2 picks\):/)
  assert.match(multi, /https:\/\/ahmed-3m\.github\.io\/news\/#first-item/)
  assert.match(multi, /https:\/\/ahmed-3m\.github\.io\/news\/#second-item/)
  assert.match(multi, /#AI #Mcp #Guardrails/)
  assert.equal(multi.match(/AI comment: /g)?.length, 2)

  console.log('self-test OK: format-social-draft')
}

const isMain = process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/'))
if (isMain) {
  const arg = process.argv[2]
  if (arg === '--self-test') {
    runSelfTest()
  } else if (arg) {
    const raw = JSON.parse(await readFile(arg, 'utf8'))
    const items = Array.isArray(raw?.items) ? raw.items : []
    const md = formatSocialDraftMarkdown(items)
    if (md) process.stdout.write(md)
  } else {
    console.error('Usage: format-social-draft.mjs <delta.json> | --self-test')
    process.exit(1)
  }
}
