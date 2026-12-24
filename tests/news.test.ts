import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import {
  canonicalNewsUrl,
  findFirstPerson,
  normalizeIncomingTags,
  sanitizeIncomingDelta,
  stripTrackingParams,
  type NewsItem,
} from '@/lib/news'
import newsCatalog from '@/lib/news-items.json' with { type: 'json' }

const BASE_ITEM: NewsItem = {
  id: 'existing-item',
  date: '2026-11-20',
  category: 'agentic',
  headline: {
    en: 'Existing Item',
    de: 'Bestehender Eintrag',
    fr: 'Élément existant',
    es: 'Elemento existente',
    ar: 'عنصر حالي',
  },
  source: 'Anthropic',
  url: 'https://example.com/existing',
  take: {
    en: 'Existing take.',
    de: 'Bestehende Einordnung.',
    fr: 'Analyse existante.',
    es: 'Análisis existente.',
    ar: 'تعليق حالي.',
  },
  tags: ['evaluation'],
}

function makeCandidate(index: number, overrides: Record<string, unknown> = {}) {
  return {
    id: `candidate-${index}`,
    date: '2026-11-27',
    category: 'agentic',
    headline: {
      en: `Headline ${index}`,
      de: `Überschrift ${index}`,
      fr: `Titre ${index}`,
      es: `Titular ${index}`,
      ar: `عنوان ${index}`,
    },
    source: 'OpenAI',
    url: `https://example.com/news-${index}?utm_source=exa&id=${index}`,
    take: {
      en: `Take ${index}.`,
      de: `Einordnung ${index}.`,
      fr: `Analyse ${index}.`,
      es: `Análisis ${index}.`,
      ar: `تعليق ${index}.`,
    },
    tags: ['agent-governance', 'governance', 'agentic-coding'],
    ...overrides,
  }
}

describe('news intake hardening', () => {
  it('strips tracking query params while preserving significant params', () => {
    assert.equal(
      stripTrackingParams('https://example.com/article?utm_source=newsletter&id=77&fbclid=xyz'),
      'https://example.com/article?id=77',
    )
    assert.equal(
      canonicalNewsUrl('https://Example.COM/article/?id=77&gclid=123#section'),
      canonicalNewsUrl('https://example.com/article?id=77'),
    )
  })

  it('normalizes overlapping tag synonyms onto canonical tags without duplicates or prototype leaks', () => {
    assert.deepEqual(
      normalizeIncomingTags(['agent-governance', 'governance', 'constructor', 'safeguards', 'guardrails']),
      ['governance', 'constructor', 'guardrails'],
    )
  })

  it('survives mixed deltas by keeping valid items and dropping invalid or duplicate siblings', () => {
    const now = new Date('2026-11-27T18:00:00Z')
    const result = sanitizeIncomingDelta(
      [BASE_ITEM],
      {
        items: [
          makeCandidate(1),
          makeCandidate(2, { take: { en: 'English only' } }), // missing 4 locales -> dropped invalid
          makeCandidate(3, { url: 'https://example.com/existing/?utm_medium=social' }), // dupe URL -> dropped duplicate
          makeCandidate(4, { url: 'https://example.com/news-1?id=1&utm_campaign=repost' }), // in-batch dupe URL -> dropped duplicate
        ],
      },
      now,
    )

    assert.equal(result.accepted.length, 1)
    assert.equal(result.accepted[0].id, 'candidate-1')
    assert.equal(result.accepted[0].url, 'https://example.com/news-1?id=1')
    assert.deepEqual(result.accepted[0].tags, ['governance', 'coding-agents'])
    assert.equal(result.dropped.length, 3)
    assert.equal(result.dropped[0].kind, 'invalid')
    assert.equal(result.dropped[1].kind, 'duplicate')
    assert.equal(result.dropped[2].kind, 'duplicate')
  })

  it('treats an all-duplicate delta as a healthy quiet no-op, but rejects an all-invalid delta', () => {
    const now = new Date('2026-11-27T18:00:00Z')
    const dupesOnly = sanitizeIncomingDelta(
      [BASE_ITEM],
      { items: [makeCandidate(1, { url: 'https://example.com/existing' })] },
      now,
    )
    assert.equal(dupesOnly.accepted.length, 0)
    assert.equal(dupesOnly.dropped.length, 1)

    assert.throws(() =>
      sanitizeIncomingDelta(
        [BASE_ITEM],
        { items: [makeCandidate(2, { url: 'http://example.com/insecure' })] },
        now,
      ),
    )

    assert.throws(() =>
      sanitizeIncomingDelta(
        [BASE_ITEM],
        { items: [makeCandidate(3, { headline: 'Bare English string' })] },
        now,
      ),
    )
  })
})

describe('news comments never speak in the first person', () => {
  it('finds first-person wording and the site owner\'s name', () => {
    const cases: Array<[NewsItem['take'], string]> = [
      [{ en: "This is the pattern I'd want before letting agents near CI." }, 'en'],
      [{ en: 'That holds for every pipeline I’ve built.' }, 'en'],
      [{ en: 'It confirms my view of agent evals.' }, 'en'],
      [{ en: 'Fine.', de: 'Das behandle ich als Marketing.' }, 'de'],
      [{ en: 'Fine.', fr: "C'est ce que j'attends d'un labo." }, 'fr'],
      [{ en: 'Fine.', es: 'Es el patrón que a mí me falta.' }, 'es'],
      [{ en: "I'm Microsoft's customer." }, 'en'],
      [{ en: 'The result holds. My reading is different.' }, 'en'],
      [{ en: 'Fine.', de: 'Gut so. Ich warte ab.' }, 'de'],
      [{ en: 'Fine.', fr: "J'attends les chiffres." }, 'fr'],
      [{ en: 'The number is new (My guess: it will not hold).' }, 'en'],
      [{ en: 'Me, less so.' }, 'en'],
      [{ en: "This is the paper I've used in production." }, 'en'],
      [{ en: 'The part I like is the audit log.' }, 'en'],
      [{ en: 'Fine.', ar: 'فأعتقد أن القياس ناقص.' }, 'ar'],
      [{ en: "We've seen this fail in production." }, 'en'],
      [{ en: 'In our experience the eval does not hold.' }, 'en'],
      [{ en: 'Fine.', es: 'Creo que la medición es incompleta.' }, 'es'],
      [{ en: 'Fine.', ar: 'وأعتقد أن القياس ناقص.' }, 'ar'],
      [{ en: 'Ahmed has run into this in production.' }, 'en'],
      [{ en: 'Fine.', ar: 'واجه أحمد هذه المشكلة.' }, 'ar'],
    ]
    for (const [take, locale] of cases) assert.equal(findFirstPerson(take)?.locale, locale, JSON.stringify(take))
  })

  it('ignores quotes, abbreviations, numerals, and generic plurals', () => {
    const takes: Array<NewsItem['take']> = [
      { en: "Shipping the 'how to use me' part with the connector helps." },
      { en: 'The user wrote "I approve" and the agent carried on.' },
      { en: 'Disk I/O dominates, and a Type I error is the costly one.' },
      { en: 'Make Me a Million-Bench is a harder test than most.', fr: 'Le banc Make Me a Million-Bench est exigeant.' },
      { en: 'Section I covers the method; the summit is in Ahmedabad.' },
      { en: 'A breach in the US will tell us whether our detection windows hold.' },
      { en: 'Fine.', de: 'Der Schritt, der Quellcode zu MIR absenkt, wird vertraut.' },
      { en: 'Fine.', fr: 'Le « comment m’utiliser » voyage enfin avec les mêmes outils.' },
    ]
    for (const take of takes) assert.equal(findFirstPerson(take), undefined, JSON.stringify(take))
  })

  it('drops a first-person item at intake and keeps its valid sibling', () => {
    const personal = makeCandidate(2)
    const result = sanitizeIncomingDelta(
      [BASE_ITEM],
      { items: [makeCandidate(1), { ...personal, take: { ...personal.take, en: 'I respect this design.' } }] },
      new Date('2026-11-27T18:00:00Z'),
    )
    assert.deepEqual(result.accepted.map((item) => item.id), ['candidate-1'])
    assert.equal(result.dropped[0].kind, 'invalid')
    assert.match(result.dropped[0].reason, /take\.en uses first person/)
  })

  it('holds for every published comment', () => {
    for (const item of newsCatalog) assert.equal(findFirstPerson(item.take), undefined, item.id)
  })
})
