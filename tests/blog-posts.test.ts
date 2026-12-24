import assert from 'node:assert/strict'
import test from 'node:test'
import { isolateFigures, keepPercentWithNumber } from '../src/lib/bidi'
import { blogPostBodies, getBlogPost } from '../src/lib/blog-posts'
import { blogPostsMeta, readingTimeLabel } from '../src/lib/blog-posts-meta'
import { languageOptions } from '../src/lib/i18n-config'

const WORDS_PER_MINUTE = 200

test('every post has a body, and every body has a post', () => {
  assert.deepEqual(blogPostBodies.map((p) => p.slug).sort(), blogPostsMeta.map((p) => p.slug).sort())
})

test('every post is complete in every language', () => {
  for (const meta of blogPostsMeta) {
    const english = getBlogPost(meta.slug, 'en')!
    for (const { code: lang } of languageOptions) {
      const post = getBlogPost(meta.slug, lang)!
      const where = `${meta.slug} (${lang})`
      assert.ok(post.title && post.excerpt && post.content.trim(), `${where}: title, excerpt or body is empty`)
      assert.equal(post.tags.length, english.tags.length, `${where}: number of tags`)
      assert.equal(post.faq.length, english.faq.length, `${where}: number of questions`)
      const headings = (text: string) => (text.match(/^##+ /gm) ?? []).length
      assert.equal(headings(post.content), headings(english.content), `${where}: number of headings`)
    }
  }
})

test('the reading time matches the length of the English text', () => {
  for (const meta of blogPostsMeta) {
    const { content, faq } = getBlogPost(meta.slug, 'en')!
    const words = [content, ...faq.flatMap((f) => [f.question, f.answer])].join(' ').trim().split(/\s+/).length
    assert.equal(
      meta.readingMinutes,
      Math.max(1, Math.round(words / WORDS_PER_MINUTE)),
      `${meta.slug} has ${words} words: update readingMinutes in blog-posts-meta.ts`,
    )
  }
})

test('a post is never marked as updated before it was published', () => {
  for (const { slug, date, lastModified } of blogPostsMeta) {
    if (lastModified) assert.ok(lastModified >= date, slug)
  }
})

test('the Arabic reading time uses the right plural', () => {
  assert.equal(readingTimeLabel(1, 'ar'), 'دقيقة قراءة')
  assert.equal(readingTimeLabel(2, 'ar'), 'دقيقتا قراءة')
  assert.equal(readingTimeLabel(5, 'ar'), '5 دقائق قراءة')
  assert.equal(readingTimeLabel(12, 'ar'), '12 دقيقة قراءة')
  assert.equal(readingTimeLabel(3, 'en'), '3 min read')
})

test('figures in Arabic text are isolated once, and code and links are left alone', () => {
  const mark = (s: string) => s.replace(/\u2066/g, '[').replace(/\u2069/g, ']')
  assert.equal(mark(isolateFigures('حقق 0.8094 ± 0.0151 دقة')), 'حقق [0.8094 ± 0.0151] دقة')
  assert.equal(mark(isolateFigures('إطارات 1920×1080، و+6.5 نقطة.')), 'إطارات [1920×1080]، و[+6.5] نقطة.')
  assert.equal(mark(isolateFigures('(\u20660.8673\u00a0±\u00a00.0230 AUROC\u2069)')), '([0.8673\u00a0±\u00a00.0230 AUROC])')
  const untouched = '`0.1 ± 0.2` و https://example.org/a-1+2 وYOLOv8 و2026-12-24'
  assert.equal(isolateFigures(untouched), untouched)
})

test('the percent sign stays with its number in German and French posts', () => {
  assert.equal(keepPercentWithNumber('99,03 % ± 0,07 % und `5 %`'), '99,03\u00a0% ± 0,07\u00a0% und `5 %`')
  for (const { slug } of blogPostsMeta) {
    for (const lang of ['de', 'fr'] as const) {
      const post = getBlogPost(slug, lang)
      assert.ok(post, slug)
      assert.doesNotMatch(`${post.title} ${post.excerpt} ${post.content} ${JSON.stringify(post.faq)}`.replace(/`[^`]*`/g, ''), /\d %/, `${slug} ${lang}`)
    }
  }
})
