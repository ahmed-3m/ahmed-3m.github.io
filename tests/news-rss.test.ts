import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { GET } from '@/app/news/feed.xml/route'
import { getAllNews, newsCategoryLabels } from '@/lib/news-items'
import { escapeXml, wrapCdata } from '@/lib/rss'

describe('news RSS entries', () => {
  it('labels each comment as AI-written, links to it, and escapes its content in the HTML description', async () => {
    const response = await GET()
    const rss = await response.text()
    const item = getAllNews('en')[0]
    const permalink = `https://ahmed-3m.github.io/news/#${encodeURIComponent(item.id)}`
    const description = `[${escapeXml(item.source)} · ${escapeXml(newsCategoryLabels[item.category].en)}] AI comment: ${escapeXml(item.take)} — <a href="${escapeXml(permalink)}">View on the site</a>`
    assert.ok(rss.includes(`<description>${wrapCdata(description)}</description>`))
    assert.ok(rss.includes(`<link>${escapeXml(item.url)}</link>`))
  })
})
