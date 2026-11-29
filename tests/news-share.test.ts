import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  buildNewsPermalink,
  parseNewsHashTarget,
  requiredVisibleCountForHash,
} from '@/lib/news-permalink'

describe('news permalink helpers', () => {
  it('builds canonical /news/#<id> permalinks', () => {
    assert.equal(
      buildNewsPermalink('openai-agent-sdk-2026'),
      'https://ahmed-3m.github.io/news/#openai-agent-sdk-2026',
    )
    assert.equal(
      buildNewsPermalink('id with space'),
      'https://ahmed-3m.github.io/news/#id%20with%20space',
    )
  })

  it('puts the shared locale before the article fragment', () => {
    assert.equal(
      buildNewsPermalink('openai-agent-sdk-2026', 'ar'),
      'https://ahmed-3m.github.io/news/?lang=ar#openai-agent-sdk-2026',
    )
    assert.equal(
      buildNewsPermalink('id with space', 'en'),
      'https://ahmed-3m.github.io/news/?lang=en#id%20with%20space',
    )
  })

  it('parses valid hashes and ignores empty or malformed ones', () => {
    assert.equal(parseNewsHashTarget('#my-news-id'), 'my-news-id')
    assert.equal(parseNewsHashTarget('my-news-id'), 'my-news-id')
    assert.equal(parseNewsHashTarget('#%20my-id%20'), 'my-id')
    assert.equal(parseNewsHashTarget(''), null)
    assert.equal(parseNewsHashTarget('#'), null)
    assert.equal(parseNewsHashTarget(null), null)
    assert.equal(parseNewsHashTarget(undefined), null)
    assert.equal(parseNewsHashTarget('#%E0%A4%A'), null)
  })

  it('expands visibleCount to pageSize boundary when hash targets a paginated item', () => {
    const ids = Array.from({ length: 60 }, (_, i) => `item-${i}`)
    assert.equal(requiredVisibleCountForHash(ids, 'item-0', 24, 24), 24)
    assert.equal(requiredVisibleCountForHash(ids, 'item-23', 24, 24), 24)
    assert.equal(requiredVisibleCountForHash(ids, 'item-24', 24, 24), 48)
    assert.equal(requiredVisibleCountForHash(ids, 'item-47', 24, 24), 48)
    assert.equal(requiredVisibleCountForHash(ids, 'item-48', 24, 24), 72)
    assert.equal(requiredVisibleCountForHash(ids, 'unknown-id', 24, 24), 24)
    assert.equal(requiredVisibleCountForHash(ids, null, 24, 24), 24)
  })
})
