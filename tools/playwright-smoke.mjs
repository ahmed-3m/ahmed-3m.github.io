// Hermetic headless-Chromium smoke gate for ./out.
// Serves ./out on 127.0.0.1:<ephemeral-port>, intercepts external network calls,
// and audits representative routes across desktop dark/light EN/DE + 375px mobile EN/DE/AR
// for console/page errors, RTL attributes, and horizontal overflow. When the build
// loads GoatCounter, it also checks that page views are counted once per route.

import { createReadStream, existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import http from 'node:http'
import { createRequire } from 'node:module'
import path from 'node:path'

const outDir = path.resolve(import.meta.dirname, '..', 'out')

const ROUTES = [
  '/',
  '/?view=full',
  '/about/',
  '/research/',
  '/blog/',
  '/blog/deterministic-guardrails-for-llm-and-agent-systems/',
  '/news/',
  '/case-studies/diffusion-ood/',
  '/case-studies/inkjet-ood/',
  '/case-studies/sihem/',
  '/impressum/',
  '/privacy/',
]

const PROFILES = [
  {
    name: 'desktop-dark-en',
    viewport: { width: 1280, height: 800 },
    theme: 'dark',
    language: 'en',
  },
  {
    name: 'desktop-light-en',
    viewport: { width: 1280, height: 800 },
    theme: 'light',
    language: 'en',
  },
  {
    name: 'desktop-light-de',
    viewport: { width: 1280, height: 800 },
    theme: 'light',
    language: 'de',
  },
  {
    name: 'mobile-en-ltr',
    viewport: { width: 375, height: 812 },
    theme: 'dark',
    language: 'en',
  },
  {
    name: 'mobile-de-ltr',
    viewport: { width: 375, height: 812 },
    theme: 'dark',
    language: 'de',
  },
  {
    name: 'mobile-light-en',
    viewport: { width: 375, height: 812 },
    theme: 'light',
    language: 'en',
  },
  {
    name: 'mobile-ar-rtl',
    viewport: { width: 375, height: 812 },
    theme: 'dark',
    language: 'ar',
  },
]

const FOOTER_LOCALES = ['en', 'de', 'fr', 'es', 'ar']

const MIME_TYPES = {
  '.css': 'text/css; charset=utf-8',
  '.gif': 'image/gif',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.pdf': 'application/pdf',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf',
  '.txt': 'text/plain; charset=utf-8',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.xml': 'application/xml; charset=utf-8',
}

function loadPlaywright() {
  const candidates = []
  if (process.env.PLAYWRIGHT_MODULE_ROOT) {
    candidates.push(path.resolve(process.env.PLAYWRIGHT_MODULE_ROOT, 'package.json'))
  }
  if (process.env.PLAYWRIGHT_DIR) {
    candidates.push(path.resolve(process.env.PLAYWRIGHT_DIR, 'package.json'))
  }
  if (process.env.NODE_PATH) {
    for (const entry of process.env.NODE_PATH.split(path.delimiter).filter(Boolean)) {
      candidates.push(path.resolve(entry, '..', 'package.json'))
      candidates.push(path.resolve(entry, 'playwright', 'package.json'))
    }
  }

  for (const anchor of candidates) {
    try {
      return createRequire(anchor)('playwright')
    } catch {
      // Fall through to next candidate.
    }
  }

  return createRequire(import.meta.url)('playwright')
}

function isInsideOutDir(absCandidate) {
  const rel = path.relative(outDir, absCandidate)
  return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel))
}

function resolveStaticFile(urlPathname) {
  let decoded
  try {
    decoded = decodeURIComponent(urlPathname)
  } catch {
    return null
  }

  const stripped = decoded.replace(/^\/+/, '')
  if (stripped === '') {
    const rootIndex = path.join(outDir, 'index.html')
    return existsSync(rootIndex) && statSync(rootIndex).isFile() ? rootIndex : null
  }

  const trimmed = stripped.replace(/\/+$/, '')
  const direct = path.join(outDir, trimmed)
  if (!isInsideOutDir(direct)) return null

  if (!decoded.endsWith('/') && existsSync(direct) && statSync(direct).isFile()) {
    return direct
  }

  const dirIndex = path.join(outDir, trimmed, 'index.html')
  if (isInsideOutDir(dirIndex) && existsSync(dirIndex) && statSync(dirIndex).isFile()) {
    return dirIndex
  }

  // Next.js 16 static export writes per-segment RSC payloads under nested
  // `__next.<first>/<rest>.txt` directories while Link prefetch probes the
  // dot-flattened `__next.<first>.<rest>.txt` path first.
  const rscMatch = trimmed.match(/^(.*\/)?__next\.([^./]+)\.(.+)\.txt$/)
  if (rscMatch) {
    const [, prefix = '', firstSeg, restSegs] = rscMatch
    const nestedRel = `${prefix}__next.${firstSeg}/${restSegs.replace(/\./g, '/')}.txt`
    const nestedAbs = path.join(outDir, nestedRel)
    if (isInsideOutDir(nestedAbs) && existsSync(nestedAbs) && statSync(nestedAbs).isFile()) {
      return nestedAbs
    }
  }

  return null
}

function startStaticServer() {
  const server = http.createServer((req, res) => {
    const method = req.method ?? 'GET'
    if (method !== 'GET' && method !== 'HEAD') {
      res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' })
      res.end('Method Not Allowed')
      return
    }

    const reqUrl = new URL(req.url ?? '/', 'http://127.0.0.1')
    const fileAbs = resolveStaticFile(reqUrl.pathname)
    if (!fileAbs) {
      const fallback404 = path.join(outDir, '404.html')
      res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' })
      if (method === 'HEAD' || !existsSync(fallback404)) {
        res.end()
      } else {
        createReadStream(fallback404).pipe(res)
      }
      return
    }

    const ext = path.extname(fileAbs).toLowerCase()
    const contentType = MIME_TYPES[ext] ?? 'application/octet-stream'
    res.writeHead(200, {
      'Content-Type': contentType,
      'Cache-Control': 'no-store',
    })
    if (method === 'HEAD') {
      res.end()
      return
    }
    createReadStream(fileAbs).pipe(res)
  })

  return new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address()
      if (!addr || typeof addr === 'string') {
        reject(new Error('Failed to bind ephemeral 127.0.0.1 port'))
        return
      }
      resolve({
        server,
        origin: `http://127.0.0.1:${addr.port}`,
      })
    })
  })
}

function closeServer(server) {
  return new Promise((resolve) => {
    server.close(() => resolve())
  })
}

const GOATCOUNTER_SCRIPT_URL = 'https://gc.zgo.at/count.js'
const GOATCOUNTER_STUB = `window.__goatcounterCounts = window.__goatcounterCounts || [];
window.goatcounter = Object.assign(window.goatcounter || {}, {
  count: function (vars) { window.__goatcounterCounts.push(vars && vars.path); },
});`

async function attachHermeticRouting(page, origin) {
  // Keep the smoke gate 100% hermetic: intercept any external http(s) calls so
  // optional third-party scripts never touch the network or emit ERR_FAILED console
  // noise. GoatCounter's count.js is replaced by a stub that records each counted
  // path in window.__goatcounterCounts instead of sending it.
  await page.route(/^https?:\/\//i, async (route) => {
    const url = new URL(route.request().url())
    if (url.origin === origin) {
      await route.continue()
      return
    }
    if (url.href === GOATCOUNTER_SCRIPT_URL) {
      await route.fulfill({
        status: 200,
        contentType: 'application/javascript; charset=utf-8',
        body: GOATCOUNTER_STUB,
      })
      return
    }
    if (route.request().resourceType() === 'script') {
      await route.fulfill({
        status: 200,
        contentType: 'application/javascript; charset=utf-8',
        body: '',
      })
      return
    }
    await route.fulfill({ status: 204, body: '' })
  })
}

function attachErrorCollectors(page) {
  const pageErrors = []
  const consoleErrors = []
  page.on('pageerror', (err) => {
    pageErrors.push(err instanceof Error ? err.message : String(err))
  })
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text())
    }
  })
  return {
    pageErrors,
    consoleErrors,
    reset() {
      pageErrors.length = 0
      consoleErrors.length = 0
    },
  }
}

async function waitForSettledLayout(page) {
  // Allow fonts and post-hydration useEffect / useLayoutEffect hooks (language/theme/view sync) to settle.
  await page.evaluate(
    () =>
      Promise.resolve(document.fonts?.ready)
        .catch(() => {})
        .then(
          () =>
            new Promise((resolve) => {
              requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
            }),
        ),
  )
}

async function checkFeaturedResearchChartCentering(page, label, failures) {
  const result = await page.evaluate(() => {
    const container = document.querySelector('.cd-research-featured')
    if (!container) return { ok: false, reason: 'missing .cd-research-featured' }
    const chart = container.querySelector('.portfolio-charts-featured')
    if (!chart) return { ok: false, reason: 'missing .portfolio-charts-featured inside .cd-research-featured' }
    const containerRect = container.getBoundingClientRect()
    const chartRect = chart.getBoundingClientRect()
    if (containerRect.width <= 0 || chartRect.width <= 0 || chartRect.height <= 0) {
      return {
        ok: false,
        reason: `zero-sized rect (containerWidth=${containerRect.width.toFixed(1)}, chart=${chartRect.width.toFixed(1)}x${chartRect.height.toFixed(1)})`,
      }
    }
    const containerCenter = (containerRect.left + containerRect.right) / 2
    const chartCenter = (chartRect.left + chartRect.right) / 2
    const delta = Math.abs(chartCenter - containerCenter)
    return { ok: delta <= 2, delta, chartCenter, containerCenter }
  })

  if (!result.ok) {
    failures.push(
      `${label}: featured research chart centering failed: ${
        result.reason ??
        `|chartCenter - containerCenter|=${result.delta.toFixed(2)}px > 2px (chart=${result.chartCenter.toFixed(1)}, container=${result.containerCenter.toFixed(1)})`
      }`,
    )
  }
}

async function runDesktopFooterChecks(browser, origin, failures) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    reducedMotion: 'reduce',
  })

  await context.addInitScript(() => {
    try {
      window.localStorage.setItem('theme', 'dark')
      if (!window.localStorage.getItem('language')) {
        window.localStorage.setItem('language', 'en')
      }
    } catch {
      // Ignore storage errors on non-http initial about:blank.
    }
  })

  const page = await context.newPage()
  await attachHermeticRouting(page, origin)
  const errors = attachErrorCollectors(page)
  let executed = 0

  try {
    for (const locale of FOOTER_LOCALES) {
      executed += 1
      errors.reset()
      const label = `[desktop-footer-1440-${locale}] /?view=full`

      if (page.url().startsWith(origin)) {
        await page.evaluate((loc) => {
          window.localStorage.setItem('theme', 'dark')
          window.localStorage.setItem('language', loc)
        }, locale)
      }

      const response = await page.goto(`${origin}/?view=full`, {
        waitUntil: 'load',
        timeout: 20_000,
      })
      if (!response || response.status() !== 200) {
        failures.push(`${label}: expected HTTP 200, received ${response?.status() ?? 'no response'}`)
        continue
      }

      // The export starts in the concise view and switches to the full one after hydration.
      // A footer that never appears is reported below.
      await page.waitForSelector('.cd-footer-meta', { state: 'attached', timeout: 10_000 }).catch(() => {})
      await waitForSettledLayout(page)

      if (errors.pageErrors.length > 0) {
        failures.push(`${label}: pageerror(s): ${errors.pageErrors.join(' | ')}`)
      }
      if (errors.consoleErrors.length > 0) {
        failures.push(`${label}: console.error(s): ${errors.consoleErrors.join(' | ')}`)
      }

      const footer = await page.evaluate((expectedLocale) => {
        const docEl = document.documentElement
        const expectedDir = expectedLocale === 'ar' ? 'rtl' : 'ltr'
        const nav = document.querySelector('.cd-footer-nav')
        const links = nav ? Array.from(nav.querySelectorAll('.cd-footer-link')) : []
        const tops = links.map((el) => el.getBoundingClientRect().top)
        const navSpread = tops.length > 0 ? Math.max(...tops) - Math.min(...tops) : null

        const meta = document.querySelector('.cd-footer-meta')
        let metaRectCount = null
        let metaHeight = null
        if (meta) {
          const range = document.createRange()
          range.selectNodeContents(meta)
          metaRectCount = range.getClientRects().length
          metaHeight = meta.getBoundingClientRect().height
        }

        return {
          lang: docEl.lang,
          dir: docEl.dir,
          expectedDir,
          hasNav: Boolean(nav),
          linkCount: links.length,
          navSpread,
          hasMeta: Boolean(meta),
          metaRectCount,
          metaHeight,
        }
      }, locale)

      if (footer.lang !== locale || footer.dir !== footer.expectedDir) {
        failures.push(
          `${label}: expected html[lang="${locale}"][dir="${footer.expectedDir}"], got lang="${footer.lang}" dir="${footer.dir}"`,
        )
      }
      if (!footer.hasNav || footer.linkCount === 0) {
        failures.push(`${label}: missing .cd-footer-nav or .cd-footer-link elements`)
      } else if (footer.navSpread > 4) {
        failures.push(
          `${label}: .cd-footer-nav wrapped across multiple rows (top spread=${footer.navSpread.toFixed(1)}px > 4px)`,
        )
      }
      if (!footer.hasMeta) {
        failures.push(`${label}: missing .cd-footer-meta`)
      } else if (
        footer.metaHeight <= 0 ||
        (footer.metaRectCount !== 1 && footer.metaHeight > 24)
      ) {
        failures.push(
          `${label}: .cd-footer-meta wrapped or empty (clientRects=${footer.metaRectCount}, height=${footer.metaHeight.toFixed(1)}px)`,
        )
      }
    }
  } finally {
    await context.close()
  }

  return executed
}

function recordCollectedErrors(errors, label, failures) {
  if (errors.pageErrors.length > 0) {
    failures.push(`${label}: pageerror(s): ${errors.pageErrors.join(' | ')}`)
  }
  if (errors.consoleErrors.length > 0) {
    failures.push(`${label}: console.error(s): ${errors.consoleErrors.join(' | ')}`)
  }
}

async function createHermeticDesktopPage(browser, origin, { theme, language }) {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    reducedMotion: 'reduce',
  })

  await context.addInitScript(
    ({ initialTheme, initialLanguage }) => {
      try {
        window.localStorage.setItem('theme', initialTheme)
        window.localStorage.setItem('language', initialLanguage)
      } catch {
        // Ignore storage errors on non-http initial about:blank.
      }
    },
    { initialTheme: theme, initialLanguage: language },
  )

  const page = await context.newPage()
  await attachHermeticRouting(page, origin)
  const errors = attachErrorCollectors(page)
  return { context, page, errors }
}

// GoatCounter runs with no_onload, so src/components/Analytics.tsx counts the first page
// itself and then every client-side route change. Skipped when the build has no site
// code (no count.js in the export), which verify-export pairs with the privacy notice.
async function runAnalyticsCountingCheck(browser, origin, failures) {
  const indexHtml = readFileSync(path.join(outDir, 'index.html'), 'utf8')
  if (!indexHtml.includes('gc.zgo.at/count.js')) return 0

  const label = '[analytics-goatcounter] / -> /about/'
  const { context, page, errors } = await createHermeticDesktopPage(browser, origin, {
    theme: 'dark',
    language: 'en',
  })
  const readCounts = () => page.evaluate(() => window.__goatcounterCounts ?? [])
  const expectCounts = async (expected, step) => {
    try {
      await page.waitForFunction(
        (want) => JSON.stringify(window.__goatcounterCounts ?? []) === JSON.stringify(want),
        expected,
        { timeout: 5_000 },
      )
    } catch {
      failures.push(
        `${label}: after ${step} expected counts ${JSON.stringify(expected)}, got ${JSON.stringify(await readCounts())}`,
      )
      return false
    }
    return true
  }

  try {
    errors.reset()
    const response = await page.goto(`${origin}/`, { waitUntil: 'load', timeout: 20_000 })
    if (!response || response.status() !== 200) {
      failures.push(`${label}: expected HTTP 200, received ${response?.status() ?? 'no response'}`)
    } else {
      const endpoint = await page
        .locator('script[data-goatcounter]')
        .first()
        .getAttribute('data-goatcounter', { timeout: 10_000 })
      if (!/^https:\/\/[a-z0-9-]+\.goatcounter\.com\/count$/.test(endpoint ?? '')) {
        failures.push(`${label}: unexpected data-goatcounter endpoint ${JSON.stringify(endpoint)}`)
      }
      // Without no_onload the real count.js would also count the first page itself,
      // which the stub cannot see, so check the setting reaches the script tag.
      const settings = await page
        .locator('script[data-goatcounter]')
        .first()
        .getAttribute('data-goatcounter-settings')
      let noOnload = false
      try {
        noOnload = JSON.parse(settings ?? '{}').no_onload === true
      } catch {
        // Reported below.
      }
      if (!noOnload) {
        failures.push(`${label}: data-goatcounter-settings must set no_onload, got ${JSON.stringify(settings)}`)
      }
      if (await expectCounts(['/'], 'first load')) {
        await waitForSettledLayout(page)
        await page.locator('main.editorial-page details > summary').click()
        await page.locator('main.editorial-page details a[href="/about/"]').first().click()
        await page.waitForURL(`${origin}/about/`, { timeout: 10_000 })
        await expectCounts(['/', '/about/'], 'client-side navigation to /about/')
      }
    }
    recordCollectedErrors(errors, label, failures)
  } catch (err) {
    failures.push(`${label}: ${err instanceof Error ? err.message : String(err)}`)
    recordCollectedErrors(errors, label, failures)
  } finally {
    await context.close()
  }
  return 1
}

// Spec 007 T050: the chat proxy URL that PR builds bake in (.github/workflows/deploy.yml).
// It never resolves; the check below answers it with a mock Worker.
const SMOKE_PROXY_URL = 'https://chat-proxy.smoke.test/'
const SMOKE_REPLY = 'Mocked v2 reply from the smoke proxy.'
const SMOKE_QUESTION = 'Tell me something unusual about his approach to testing'
const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
}

function bundleHasSmokeProxy() {
  const dir = path.join(outDir, '_next', 'static', 'chunks')
  if (!existsSync(dir)) return false
  const stack = [dir]
  while (stack.length > 0) {
    const current = stack.pop()
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const full = path.join(current, entry.name)
      if (entry.isDirectory()) stack.push(full)
      else if (entry.name.endsWith('.js') && readFileSync(full, 'utf8').includes(SMOKE_PROXY_URL)) return true
    }
  }
  return false
}

// An open question (no prepared answer) goes to the mocked proxy. The request must be v2
// with retrieved entry IDs, and the streamed reply must be shown. Skipped locally when the
// build has no smoke proxy URL; on CI that is a failure, since PR builds always set it.
async function runGenieProxyCheck(browser, origin, failures) {
  const label = '[genie-v2-proxy] /'
  if (!bundleHasSmokeProxy()) {
    if (process.env.GITHUB_ACTIONS) {
      failures.push(`${label}: the build has no NEXT_PUBLIC_CHAT_PROXY_URL=${SMOKE_PROXY_URL}, so the chat mock cannot run`)
      return 1
    }
    return 0
  }

  const { context, page, errors } = await createHermeticDesktopPage(browser, origin, { theme: 'light', language: 'en' })
  const bodies = []
  // Registered after the hermetic routes, so it takes precedence for this URL.
  await page.route(`${SMOKE_PROXY_URL}**`, async (route) => {
    const request = route.request()
    if (request.method() === 'OPTIONS') {
      await route.fulfill({ status: 204, headers: CORS_HEADERS, body: '' })
      return
    }
    let body = null
    try {
      body = JSON.parse(request.postData() ?? '')
    } catch {
      // Recorded as null and reported below.
    }
    bodies.push(body)
    const events = [
      `data: ${JSON.stringify({ choices: [{ delta: { content: SMOKE_REPLY } }] })}`,
      `data: ${JSON.stringify({ choices: [{ delta: {}, finish_reason: 'stop' }] })}`,
      'data: [DONE]',
    ]
    await route.fulfill({
      status: 200,
      headers: { ...CORS_HEADERS, 'Content-Type': 'text/event-stream' },
      body: `${events.join('\n\n')}\n\n`,
    })
  })

  try {
    errors.reset()
    const response = await page.goto(`${origin}/?view=full`, { waitUntil: 'load', timeout: 20_000 })
    if (!response || response.status() !== 200) {
      failures.push(`${label}: expected HTTP 200, received ${response?.status() ?? 'no response'}`)
    } else {
      await waitForSettledLayout(page)
      await page.locator('button[aria-controls="chatbot-dialog"]').click()
      const formInput = page.locator('#ahmed-chatbot-panel form input').first()
      await formInput.waitFor({ state: 'visible', timeout: 10_000 })
      if ((await formInput.getAttribute('maxlength')) !== '2000') {
        failures.push(`${label}: the chat input has no 2,000-character limit`)
      }
      await formInput.fill(SMOKE_QUESTION)
      await formInput.press('Enter')
      try {
        await page.waitForFunction(
          (reply) => (document.querySelector('#ahmed-chatbot-panel [role="log"]')?.textContent ?? '').includes(reply),
          SMOKE_REPLY,
          { timeout: 10_000 },
        )
      } catch {
        failures.push(`${label}: the mocked reply was not shown`)
      }

      if (bodies.length === 0) {
        failures.push(`${label}: the chat proxy mock was never called (the question may have a prepared answer)`)
      }
      for (const body of bodies) {
        if (body?.version !== 2) failures.push(`${label}: request body is not v2: ${JSON.stringify(body)?.slice(0, 200)}`)
        else if (!Array.isArray(body.entryIds) || body.entryIds.length === 0) {
          failures.push(`${label}: request body has no entryIds`)
        } else if ('messages' in body || 'model' in body) {
          failures.push(`${label}: request body still has v1 fields`)
        }
      }
    }
    recordCollectedErrors(errors, label, failures)
  } catch (err) {
    failures.push(`${label}: ${err instanceof Error ? err.message : String(err)}`)
    recordCollectedErrors(errors, label, failures)
  } finally {
    await context.close()
  }
  return 1
}

async function runInteractiveSmokeChecks(browser, origin, failures) {
  let executed = 0

  // 1) Genie interactive AR flow on `/` (ar, dark, desktop 1280x800).
  {
    const label = '[interactive-genie-ar] /'
    executed += 1
    const { context, page, errors } = await createHermeticDesktopPage(browser, origin, {
      theme: 'dark',
      language: 'ar',
    })

    try {
      errors.reset()
      const response = await page.goto(`${origin}/?view=full`, {
        waitUntil: 'load',
        timeout: 20_000,
      })
      if (!response || response.status() !== 200) {
        failures.push(`${label}: expected HTTP 200, received ${response?.status() ?? 'no response'}`)
      } else {
        await waitForSettledLayout(page)
        await page.locator('button[aria-controls="chatbot-dialog"]').click()

        const formInput = page.locator('#ahmed-chatbot-panel form input').first()
        await formInput.waitFor({ state: 'visible', timeout: 10_000 })
        await formInput.fill('ما أفضل نتيجة AUROC؟')
        await formInput.press('Enter')

        await page.waitForFunction(
          () => {
            const log = document.querySelector('#ahmed-chatbot-panel [role="log"]')
            if (!log) return false
            const hasBdiPlusMinus = Array.from(log.querySelectorAll('bdi[dir="ltr"]')).some((el) =>
              (el.textContent ?? '').includes('±'),
            )
            if (!hasBdiPlusMinus) return false
            return Array.from(log.children).some((entry) => {
              const text = entry.textContent ?? ''
              return text.includes('±') && Boolean(entry.querySelector('bdi[dir="ltr"]'))
            })
          },
          null,
          { timeout: 10_000 },
        )

        await page.keyboard.press('Escape')
        await page.waitForFunction(
          () => document.querySelector('#chatbot-dialog')?.getAttribute('aria-hidden') === 'true',
          null,
          { timeout: 5_000 },
        )
      }
      recordCollectedErrors(errors, label, failures)
    } catch (err) {
      failures.push(`${label}: ${err instanceof Error ? err.message : String(err)}`)
      recordCollectedErrors(errors, label, failures)
    } finally {
      await context.close()
    }
  }

  // 2–4) Desktop EN dark interactive flows (`MergeproofDemo`, `SihemWalkthrough`, `OodDemo`).
  const { context, page, errors } = await createHermeticDesktopPage(browser, origin, {
    theme: 'dark',
    language: 'en',
  })

  try {
    // 2) MergeproofDemo flow on `/` (en, dark, desktop 1280x800).
    {
      const label = '[interactive-mergeproof-en] /'
      executed += 1
      errors.reset()

      try {
        const response = await page.goto(`${origin}/?view=concise&lang=en&ref=smoke`, {
          waitUntil: 'load',
          timeout: 20_000,
        })
        if (!response || response.status() !== 200) {
          failures.push(`${label}: expected HTTP 200, received ${response?.status() ?? 'no response'}`)
        } else {
          await waitForSettledLayout(page)
          await page.locator('main.editorial-page #projects button').click()
          await page.waitForURL(url => url.searchParams.get('lang') === 'en' && url.searchParams.get('ref') === 'smoke' && url.searchParams.get('view') === 'full' && url.hash === '#mergeproof-playground')

          const demo = page.locator('#mergeproof-playground .mp-demo')
          await demo.waitFor({ state: 'visible', timeout: 5_000 })

          const scenarioBtns = demo.locator('[role="tablist"] [role="tab"], .mp-scenario-btn')
          const btnCount = await scenarioBtns.count()
          if (btnCount < 2) {
            failures.push(`${label}: expected at least 2 Mergeproof scenario buttons, got ${btnCount}`)
          } else {
            const panel = demo.locator('[role="tabpanel"], .mp-panel').first()
            const beforeText = await panel.innerText()
            await scenarioBtns.nth(1).click()

            await page.waitForFunction(
              (prev) => {
                const activePanel = document.querySelector('#mergeproof-playground')?.querySelector('[role="tabpanel"], .mp-panel')
                if (!activePanel) return false
                return activePanel.innerText.trim() !== prev.trim()
              },
              beforeText,
              { timeout: 5_000 },
            )
          }
        }
        recordCollectedErrors(errors, label, failures)
      } catch (err) {
        failures.push(`${label}: ${err instanceof Error ? err.message : String(err)}`)
        recordCollectedErrors(errors, label, failures)
      }
    }

    // 3) SihemWalkthrough flow on `/case-studies/sihem/` (en, dark, desktop 1280x800).
    {
      const label = '[interactive-sihem-en] /case-studies/sihem/'
      executed += 1
      errors.reset()

      try {
        const response = await page.goto(`${origin}/case-studies/sihem/`, {
          waitUntil: 'load',
          timeout: 20_000,
        })
        if (!response || response.status() !== 200) {
          failures.push(`${label}: expected HTTP 200, received ${response?.status() ?? 'no response'}`)
        } else {
          await waitForSettledLayout(page)
          const walkthrough = page.locator('#walkthrough, .sihem-wt-section').first()
          const tabs = walkthrough.locator('[role="tablist"] [role="tab"]')
          const tabCount = await tabs.count()
          if (tabCount < 2) {
            failures.push(`${label}: expected at least 2 walkthrough tabs, got ${tabCount}`)
          } else {
            const secondTab = tabs.nth(1)
            await secondTab.click()

            const selected = await secondTab.getAttribute('aria-selected')
            if (selected !== 'true') {
              failures.push(`${label}: expected 2nd tab aria-selected="true", got "${selected}"`)
            }

            const activePanel = walkthrough.locator('[role="tabpanel"]:not([hidden])').first()
            await activePanel.waitFor({ state: 'visible', timeout: 5_000 })
            const panelText = await activePanel.innerText()
            if (!panelText.includes('0 LLM calls')) {
              failures.push(`${label}: expected quiet-hours panel to include "0 LLM calls"`)
            }
          }
        }
        recordCollectedErrors(errors, label, failures)
      } catch (err) {
        failures.push(`${label}: ${err instanceof Error ? err.message : String(err)}`)
        recordCollectedErrors(errors, label, failures)
      }
    }

    // 4) OodDemo flow on `/research/` (en, dark, desktop 1280x800).
    {
      const label = '[interactive-ood-en] /research/'
      executed += 1
      errors.reset()

      try {
        const response = await page.goto(`${origin}/research/`, {
          waitUntil: 'load',
          timeout: 20_000,
        })
        if (!response || response.status() !== 200) {
          failures.push(`${label}: expected HTTP 200, received ${response?.status() ?? 'no response'}`)
        } else {
          await waitForSettledLayout(page)
          const explorer = page.locator('#ood-explorer, .ood-demo').first()
          await explorer.scrollIntoViewIfNeeded()

          const slider = explorer.locator('input[type="range"]').first()
          try {
            await slider.waitFor({ state: 'visible', timeout: 3_000 })
          } catch {
            const loadBtn = explorer.locator('button').first()
            if (await loadBtn.isVisible()) {
              await loadBtn.click()
            }
            await slider.waitFor({ state: 'visible', timeout: 5_000 })
          }

          const extractFpr = (text) => text.match(/FPR\s*=\s*([0-9]+(?:\.[0-9]+)?%)/)?.[1] ?? null
          const beforeText = await explorer.innerText()
          const beforeVal = await slider.inputValue()
          const beforeFpr = extractFpr(beforeText)
          await slider.focus()
          await page.keyboard.press('PageDown')

          await page.waitForFunction(
            ({ prevVal, prevFpr }) => {
              const root = document.querySelector('#ood-explorer, .ood-demo')
              const range = root?.querySelector('input[type="range"]')
              if (!root || !(root instanceof HTMLElement) || !(range instanceof HTMLInputElement)) {
                return false
              }
              const nextFpr = root.innerText.match(/FPR\s*=\s*([0-9]+(?:\.[0-9]+)?%)/)?.[1] ?? null
              return range.value !== prevVal && nextFpr !== null && nextFpr !== prevFpr
            },
            { prevVal: beforeVal, prevFpr: beforeFpr },
            { timeout: 5_000 },
          )

          const afterText = await explorer.innerText()
          const afterFpr = extractFpr(afterText)
          if (!beforeFpr || !afterFpr || afterFpr === beforeFpr) {
            failures.push(
              `${label}: expected threshold-dependent FPR diagnostic to change (before=${beforeFpr}, after=${afterFpr})`,
            )
          }
        }
        recordCollectedErrors(errors, label, failures)
      } catch (err) {
        failures.push(`${label}: ${err instanceof Error ? err.message : String(err)}`)
        recordCollectedErrors(errors, label, failures)
      }
    }

    // 5) Keyboard Skip-to-Content link + #main landmark on `/`.
    {
      const label = '[interactive-skip-link] /'
      executed += 1
      errors.reset()

      try {
        const response = await page.goto(`${origin}/`, {
          waitUntil: 'load',
          timeout: 20_000,
        })
        if (!response || response.status() !== 200) {
          failures.push(`${label}: expected HTTP 200, received ${response?.status() ?? 'no response'}`)
        } else {
          await waitForSettledLayout(page)
          const skipLink = page.locator('a.cd-skip-link[href="#main"]').first()
          const mainLandmark = page.locator('main#main').first()
          if ((await skipLink.count()) === 0) {
            failures.push(`${label}: missing a.cd-skip-link[href="#main"]`)
          } else if ((await mainLandmark.count()) === 0) {
            failures.push(`${label}: missing main#main landmark target`)
          } else {
            await page.keyboard.press('Tab')
            try {
              await page.waitForFunction(
                () => {
                  const el = document.querySelector('a.cd-skip-link[href="#main"]')
                  if (!el || document.activeElement !== el) return false
                  const style = getComputedStyle(el)
                  return (
                    style.clipPath === 'none' &&
                    style.outlineStyle !== 'none' &&
                    (parseFloat(style.outlineWidth) || 0) >= 2
                  )
                },
                undefined,
                { timeout: 2_000 },
              )
            } catch {
              // Fall through so the assertion below reports the exact computed state.
            }
            const focusInfo = await skipLink.evaluate((el) => {
              const style = getComputedStyle(el)
              return {
                isActive: document.activeElement === el,
                outlineStyle: style.outlineStyle,
                outlineWidth: parseFloat(style.outlineWidth) || 0,
                clipPath: style.clipPath,
              }
            })
            const box = await skipLink.boundingBox()
            if (
              !focusInfo.isActive ||
              focusInfo.outlineStyle === 'none' ||
              focusInfo.outlineWidth < 2 ||
              focusInfo.clipPath !== 'none'
            ) {
              failures.push(
                `${label}: skip link did not receive visible keyboard focus on Tab (${JSON.stringify(focusInfo)})`,
              )
            }
            if (!box || box.width < 40 || box.height < 20) {
              failures.push(
                `${label}: skip link did not expand visibly on focus (box=${JSON.stringify(box)})`,
              )
            }
          }
        }
        recordCollectedErrors(errors, label, failures)
      } catch (err) {
        failures.push(`${label}: ${err instanceof Error ? err.message : String(err)}`)
        recordCollectedErrors(errors, label, failures)
      }
    }

    // 6) Full-portfolio view persistence across /news/ + homepage smart news arrows + /news/ tag filters.
    {
      const label = '[interactive-news-and-back-view] / -> /?view=full -> /news/ -> back'
      executed += 1
      errors.reset()

      try {
        const response = await page.goto(`${origin}/?view=concise`, {
          waitUntil: 'load',
          timeout: 20_000,
        })
        if (!response || response.status() !== 200) {
          failures.push(`${label}: expected HTTP 200, received ${response?.status() ?? 'no response'}`)
        } else {
          await waitForSettledLayout(page)
          await page.evaluate(() => {
            window.__smokeSpaSentinel = 'alive'
          })
          const conciseHero = page.locator('main.editorial-page header#hero')
          const themeToggle = conciseHero.getByRole('button')
          const initialTheme = await page.locator('html').getAttribute('data-theme')
          const otherTheme = initialTheme === 'dark' ? 'light' : 'dark'
          await themeToggle.click()
          await page.locator(`html[data-theme="${otherTheme}"]`).waitFor()
          await themeToggle.click()
          await page.locator(`html[data-theme="${initialTheme}"]`).waitFor()
          await conciseHero.locator('a[href="/?view=full"]').click()
          await page.locator('main.cd-full-portfolio #news').waitFor({ state: 'visible', timeout: 5_000 })

          // Browser Back right after switching to Full must restore the initial Concise homepage
          // via client-side history state without triggering a full document reload.
          await page.goBack({ waitUntil: 'load', timeout: 10_000 })
          await waitForSettledLayout(page)
          if ((await page.locator('main.cd-full-portfolio').count()) !== 0) {
            failures.push(`${label}: browser goBack() after switching to Full did not restore concise homepage`)
          }
          if ((await page.evaluate(() => window.__smokeSpaSentinel)) !== 'alive') {
            failures.push(`${label}: browser goBack() to initial / triggered a full page reload (__NA lost)`)
          }
          await page.goForward({ waitUntil: 'load', timeout: 10_000 })
          await page.locator('main.cd-full-portfolio #news').waitFor({ state: 'visible', timeout: 5_000 })

          const newsSection = page.locator('main.cd-full-portfolio #news')
          await newsSection.scrollIntoViewIfNeeded()

          const prevArrow = newsSection.locator('.cd-news-arrow--prev')
          const nextArrow = newsSection.locator('.cd-news-arrow--next')
          const firstTitleBefore = await newsSection.locator('.cd-wc-title').first().innerText()

          if (!(await prevArrow.isDisabled())) {
            failures.push(`${label}: expected prev news arrow to start disabled on page 1`)
          }
          if (await nextArrow.isDisabled()) {
            failures.push(`${label}: expected next news arrow to start enabled on page 1`)
          } else {
            await nextArrow.click()
            await page.waitForFunction(
              (prevTitle) => {
                const first = document.querySelector('#news .cd-wc-title')
                return Boolean(first && first.textContent && first.textContent.trim() !== prevTitle.trim())
              },
              firstTitleBefore,
              { timeout: 5_000 },
            )
            if (await prevArrow.isDisabled()) {
              failures.push(`${label}: expected prev news arrow to become enabled on page 2`)
            }
          }

          await newsSection.locator('a[href="/news/"]').click()
          await page.waitForURL(`${origin}/news/`, { timeout: 10_000 })
          await waitForSettledLayout(page)

          const firstTagChip = page.locator('.news-tags-cloud .news-tag-chip').first()
          await firstTagChip.waitFor({ state: 'visible', timeout: 5_000 })
          await firstTagChip.click()
          if ((await firstTagChip.getAttribute('aria-pressed')) !== 'true') {
            failures.push(`${label}: expected clicked /news/ tag chip to set aria-pressed="true"`)
          }
          await page.locator('.news-reset-btn').first().waitFor({ state: 'visible', timeout: 5_000 })

          // Browser Back must return to Full portfolio (not concise).
          await page.goBack({ waitUntil: 'load', timeout: 10_000 })
          await waitForSettledLayout(page)
          if ((await page.locator('main.cd-full-portfolio').count()) === 0) {
            failures.push(`${label}: browser goBack() from /news/ reset homepage to concise view instead of keeping full view`)
          }

          // In-page "Back to home" link on /news/ must also return to Full portfolio,
          // and clicking a same-page /news/ link while filtered must reset active filters.
          await page.locator('main.cd-full-portfolio #news a[href="/news/"]').click()
          await page.waitForURL(`${origin}/news/`, { timeout: 10_000 })
          await waitForSettledLayout(page)
          await firstTagChip.click()
          await page.locator('.news-reset-btn').first().waitFor({ state: 'visible', timeout: 5_000 })
          await page.locator('footer .cd-footer-link[href="/news/"]').click()
          await page.waitForURL(`${origin}/news/`, { timeout: 10_000 })
          await waitForSettledLayout(page)
          if ((await firstTagChip.getAttribute('aria-pressed')) !== 'false') {
            failures.push(`${label}: clicking /news/ footer link did not reset active tag filter`)
          }
          if ((await page.locator('.news-reset-btn').count()) !== 0) {
            failures.push(`${label}: clicking /news/ footer link left .news-reset-btn visible`)
          }
          await page.locator('main#main a[href^="/"]').first().click()
          await waitForSettledLayout(page)
          if ((await page.locator('main.cd-full-portfolio').count()) === 0) {
            failures.push(`${label}: clicking Back to home on /news/ reset homepage to concise view instead of keeping full view`)
          }
        }

        // Shared locale links stay intact while filtering and on client-side history changes.
        await page.goto(`${origin}/news/?lang=ar&ref=smoke#main`, { waitUntil: 'load', timeout: 20_000 })
        await page.locator('html[lang="ar"][dir="rtl"]').waitFor()
        await waitForSettledLayout(page)
        if (new URL(page.url()).searchParams.get('lang') !== 'ar') {
          throw new Error('News hydration removed the shared language')
        }

        await page.locator('.news-tags-cloud .news-tag-chip').first().click()
        await page.waitForURL((url) => url.searchParams.has('tag'))
        const filteredUrl = new URL(page.url())
        if (filteredUrl.searchParams.get('lang') !== 'ar' ||
            filteredUrl.searchParams.get('ref') !== 'smoke' || filteredUrl.hash !== '#main') {
          throw new Error('News filtering changed the language, unrelated query string, or fragment')
        }

        await page.evaluate(() => {
          Object.defineProperty(navigator, 'clipboard', {
            configurable: true,
            value: { writeText: async (value) => { window.__smokeNewsLink = value } },
          })
        })
        const card = page.locator('article.portfolio-feed-card[id]').first()
        const itemId = await card.getAttribute('id')
        await card.locator('button[aria-label]').click()
        const copiedTarget = `https://ahmed-3m.github.io/news/?lang=ar#${encodeURIComponent(itemId)}`
        await page.waitForFunction((target) => window.__smokeNewsLink === target, copiedTarget, { timeout: 5_000 })

        await page.evaluate(() => {
          window.__smokeSpaSentinel = 'alive'
          const url = new URL(window.location.href)
          url.searchParams.set('lang', 'de')
          window.history.pushState({ localeSmoke: true }, '', url)
        })
        await page.locator('html[lang="de"][dir="ltr"]').waitFor()
        await page.locator('.cd-lang-trigger').click()
        await page.locator('.cd-lang-option').filter({ has: page.locator('[lang="en"]') }).click()
        await page.locator('html[lang="en"][dir="ltr"]').waitFor()
        await page.waitForURL((url) => !url.searchParams.has('lang'))

        const expectedUrl = new URL(filteredUrl)
        expectedUrl.searchParams.delete('lang')
        if (page.url() !== expectedUrl.href || !(await page.evaluate(() => history.state?.localeSmoke))) {
          throw new Error('Language picker changed the active filters, fragment, or custom history state')
        }

        await page.goBack({ waitUntil: 'load', timeout: 10_000 })
        await page.locator('html[lang="ar"][dir="rtl"]').waitFor()
        if (page.url() !== filteredUrl.href || (await page.evaluate(() => window.__smokeSpaSentinel)) !== 'alive') {
          throw new Error('Browser Back did not restore the explicit Arabic URL in the same document')
        }

        await page.goForward({ waitUntil: 'load', timeout: 10_000 })
        await page.waitForURL(expectedUrl.href)
        if ((await page.evaluate(() => window.__smokeSpaSentinel)) !== 'alive') {
          throw new Error('Browser Forward reloaded the document after choosing a language')
        }
        recordCollectedErrors(errors, label, failures)
      } catch (err) {
        failures.push(`${label}: ${err instanceof Error ? err.message : String(err)}`)
        recordCollectedErrors(errors, label, failures)
      }
    }

    // 7) A shared section URL opens the view that actually contains the section.
    {
      const label = '[portfolio-deep-links] research section and homepage view history'
      executed += 1
      errors.reset()

      try {
        await page.goto(`${origin}/research/#separation-loss`, { waitUntil: 'load' })
        await page.locator('#separation-loss').waitFor({ state: 'visible' })
        if (page.url() !== `${origin}/research/#separation-loss`) {
          throw new Error('The standalone research link changed its URL')
        }

        await page.goto(`${origin}/?view=concise&lang=en#separation-loss`, { waitUntil: 'load' })
        const fullSection = page.locator('main.cd-full-portfolio #separation-loss')
        await fullSection.waitFor({ state: 'visible' })
        const sectionUrl = new URL(page.url())
        if (sectionUrl.searchParams.get('view') !== 'full' ||
            sectionUrl.searchParams.get('lang') !== 'en' || sectionUrl.hash !== '#separation-loss') {
          throw new Error('The homepage deep link did not preserve the language and point to full view')
        }

        await page.locator('button.cd-nav-view-toggle').first().click()
        await page.locator('main.editorial-page').waitFor({ state: 'visible' })
        if (page.url() !== `${origin}/?lang=en`) {
          throw new Error('Switching to the concise homepage retained a stale section or removed the language')
        }

        await page.goBack({ waitUntil: 'load' })
        await fullSection.waitFor({ state: 'visible' })
        if (page.url() !== sectionUrl.href) {
          throw new Error('Browser Back did not restore the full homepage deep link')
        }
        recordCollectedErrors(errors, label, failures)
      } catch (err) {
        failures.push(`${label}: ${err instanceof Error ? err.message : String(err)}`)
        recordCollectedErrors(errors, label, failures)
      }
    }

  } finally {
    await context.close()
  }

  return executed
}

if (!existsSync(outDir) || !statSync(outDir).isDirectory()) {
  console.error(`playwright-smoke: missing export directory ${outDir} (run \`npm run build\` first).`)
  process.exit(1)
}

const { chromium } = loadPlaywright()
const { server, origin } = await startStaticServer()
let browser = null
const failures = []
let checksRun = 0
let analyticsChecks = 0
let genieProxyChecks = 0

try {
  browser = await chromium.launch({ headless: true, ...(process.env.PLAYWRIGHT_CHROMIUM_CHANNEL ? { channel: process.env.PLAYWRIGHT_CHROMIUM_CHANNEL } : {}) })

  for (const profile of PROFILES) {
    const context = await browser.newContext({
      viewport: profile.viewport,
      reducedMotion: 'reduce',
    })

    await context.addInitScript(
      ({ theme, language }) => {
        try {
          window.localStorage.setItem('theme', theme)
          window.localStorage.setItem('language', language)
        } catch {
          // Ignore storage errors on non-http initial about:blank.
        }
      },
      { theme: profile.theme, language: profile.language },
    )

    const page = await context.newPage()
    await attachHermeticRouting(page, origin)
    const errors = attachErrorCollectors(page)

    for (const routePath of ROUTES) {
      checksRun += 1
      errors.reset()
      const label = `[${profile.name}] ${routePath}`

      const response = await page.goto(`${origin}${routePath}`, {
        waitUntil: 'load',
        timeout: 20_000,
      })

      if (!response || response.status() !== 200) {
        failures.push(`${label}: expected HTTP 200, received ${response?.status() ?? 'no response'}`)
        continue
      }

      await waitForSettledLayout(page)

      const metrics = await page.evaluate(() => {
        const docEl = document.documentElement
        return {
          scrollWidth: docEl.scrollWidth,
          clientWidth: docEl.clientWidth,
          dir: docEl.dir,
          lang: docEl.lang,
          theme: docEl.getAttribute('data-theme'),
        }
      })

      if (errors.pageErrors.length > 0) {
        failures.push(`${label}: pageerror(s): ${errors.pageErrors.join(' | ')}`)
      }
      if (errors.consoleErrors.length > 0) {
        failures.push(`${label}: console.error(s): ${errors.consoleErrors.join(' | ')}`)
      }
      if (metrics.theme !== profile.theme) {
        failures.push(`${label}: expected data-theme="${profile.theme}", got "${metrics.theme}"`)
      }
      if (profile.language === 'ar') {
        if (metrics.dir !== 'rtl' || metrics.lang !== 'ar') {
          failures.push(
            `${label}: expected html[dir="rtl"][lang="ar"], got dir="${metrics.dir}" lang="${metrics.lang}"`,
          )
        }
      } else if (metrics.dir === 'rtl' || metrics.lang !== profile.language) {
        failures.push(
          `${label}: expected LTR lang="${profile.language}", got dir="${metrics.dir}" lang="${metrics.lang}"`,
        )
      }

      if (metrics.scrollWidth > metrics.clientWidth) {
        const culprits = await page.evaluate(() => {
          const vw = document.documentElement.clientWidth
          const list = []
          for (const el of document.querySelectorAll('body *')) {
            const rect = el.getBoundingClientRect()
            if (rect.width === 0 && rect.height === 0) continue
            if (rect.right > vw + 0.5 || rect.left < -0.5) {
              const id = el.id ? `#${el.id}` : ''
              const cls =
                typeof el.className === 'string' && el.className.trim()
                  ? `.${el.className.trim().split(/\s+/).slice(0, 2).join('.')}`
                  : ''
              list.push(
                `${el.tagName.toLowerCase()}${id}${cls} (left=${rect.left.toFixed(1)}, right=${rect.right.toFixed(1)})`,
              )
              if (list.length >= 5) break
            }
          }
          return list
        })
        failures.push(
          `${label}: horizontal overflow scrollWidth=${metrics.scrollWidth} > clientWidth=${metrics.clientWidth}` +
            (culprits.length ? ` [${culprits.join('; ')}]` : ''),
        )
      }

      if (profile.name === 'desktop-dark-en' && routePath === '/research/') {
        checksRun += 1
        await checkFeaturedResearchChartCentering(page, label, failures)
      }
    }

    await context.close()
  }

  checksRun += await runDesktopFooterChecks(browser, origin, failures)
  checksRun += await runInteractiveSmokeChecks(browser, origin, failures)
  analyticsChecks = await runAnalyticsCountingCheck(browser, origin, failures)
  checksRun += analyticsChecks
  genieProxyChecks = await runGenieProxyCheck(browser, origin, failures)
  checksRun += genieProxyChecks
} finally {
  if (browser) {
    await browser.close()
  }
  await closeServer(server)
}

if (failures.length > 0) {
  console.error(`playwright-smoke: FAILED (${failures.length} issue(s) across ${checksRun} checks):`)
  for (const failure of failures) {
    console.error(`  - ${failure}`)
  }
  process.exit(1)
}

console.log(
  `playwright-smoke: OK (${checksRun} checks: ${PROFILES.length} profiles × ${ROUTES.length} routes + ${FOOTER_LOCALES.length} desktop footer locales + /research/ chart centering + 7 interactive flows` +
    (analyticsChecks ? ' + GoatCounter page-view counting' : '; analytics off, counting check skipped') +
    (genieProxyChecks ? ' + Genie v2 request to a mocked proxy' : '; no smoke proxy URL, Genie proxy check skipped') +
    ')',
)
