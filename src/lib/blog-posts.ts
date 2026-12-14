import { type Language } from '@/lib/i18n-config'
import type { BlogFaqItem, BlogCitation } from './blog-posts-meta'

export type { BlogFaqItem, BlogCitation }

export interface BlogPostTranslation {
  title: string
  excerpt: string
  tags: string[]
  content: string
  readingTime: string
  faq: BlogFaqItem[]
}

export interface BlogPost {
  slug: string
  date: string
  ogImage?: string
  lastModified?: string
  citation?: BlogCitation
  translations: Record<Language, BlogPostTranslation>
}

export interface LocalizedBlogPost extends BlogPostTranslation {
  slug: string
  date: string
  ogImage?: string
  lastModified?: string
  citation?: BlogCitation
}

const blogPosts: BlogPost[] = [
  {
    slug: 'multilingual-claim-verification-and-zero-leak-llm-proxies',
    date: '2026-12-04',
    lastModified: '2026-12-04',
    translations: {
      en: {
        title: 'Multilingual Claim Verification and Zero-Leak LLM Proxies',
        excerpt:
          "How Spec 008 enforces multilingual figure integrity across five locales, SVGs, OG PNG locks, and llms.txt, paired with Spec 007's zero-leak Cloudflare Worker chat proxy, Durable Object budgets, and content-free telemetry.",
        tags: ['LLM Systems', 'Verification', 'Cloudflare Workers', 'TypeScript', 'Static Export', 'i18n'],
        readingTime: '10 min read',
        faq: [
          {
            question: 'How does Spec 008 verify numbers across five languages on a single-locale static export?',
            answer:
              "Next.js static export emits English HTML, while German, French, Spanish, and Arabic strings live in TypeScript maps and client bundles. Spec 008 pairs a TypeScript AST source scanner over every locale map with an export scanner over built HTML, JS bundles, llms.txt, SVGs, and Genie's prompt.json.",
          },
          {
            question: "Why does the Cloudflare Worker compose Genie's system prompt instead of accepting one from the browser?",
            answer:
              'An Origin header check alone can be spoofed outside browsers, turning a proxy with a system prompt field into an open model relay. In Spec 007, the client sends only a v2 selector payload (turns, lane, provider, context, and up to 4 entry IDs), while the Worker builds the prompt from published or bundled rules.',
          },
          {
            question: 'How do Durable Object budgets and ESLint import boundaries fail closed?',
            answer:
              'Each provider uses a SQLite-backed GenieBudget Durable Object for atomic 5-hour and daily UTC counters, returning HTTP 503 if the cap is reached or the binding times out. At build time, ESLint no-restricted-imports and verify-export keep retired figures and Genie rule sentences out of client JS bundles.',
          },
        ],
        content: `
## Two Silent Failure Modes on Static AI Sites

When a static portfolio publishes ML benchmarks alongside an interactive LLM assistant, two reliability gaps tend to appear quietly:

1. **Metric drift across locales and assets:** A thesis result edited in one React component drifts out of sync with German or French translations, Arabic RTL blocks, README SVGs, OpenGraph PNGs, \`llms.txt\`, and chatbot knowledge entries—dropping spreads or qualifiers along the way.
2. **Client-owned system prompts behind a thin CORS proxy:** If the browser assembles the \`system\` message and selects the model and \`max_tokens\`, any script setting an \`Origin\` header can hijack the Worker as an unauthenticated relay against your provider quota.

Across **Spec 008** (\`claims-registry\`) and **Spec 007** (\`worker-hardening\`), this repository solves both problems with deterministic build gates and strict runtime boundaries.

## Spec 008: Deterministic Multilingual Claim Verification

The core invariant is simple: quantitative claims come from one data module (\`src/lib/ood-explorer-data.ts\`) and pass through automated checks in all five site languages (\`en\`, \`de\`, \`fr\`, \`es\`, \`ar\`) before deployment.

### 1. Registry, Derived Metrics, and Locale Formatting

\`src/lib/claims/registry.ts\` organizes backed numbers into two tiers:

- **Named claims (\`CLAIMS\`):** Headline metrics carrying exact decimal precision, spreads, units, required qualifier IDs (\`QUALIFIERS\`), and provenance references. Derived values such as \`DERIVED.separationGainPp\` and \`DERIVED.externalAurocMean\` are computed directly from the data file instead of stored as separate literals.
- **Data-backed values (\`collectDataNumbers\`):** Remaining non-plot constants and percentage conversions from explicit \`auroc\`, \`acc\`, \`fpr95\`, \`auprc\`, or \`f1\` mean/std fields, preventing non-metric arrays like noise schedules or raw p-values from accidentally masquerading as headline percentages.

\`formatClaim(id, lang, variant)\` renders each named claim consistently across five locales: English and Spanish use decimal points, German and French use decimal commas with spaced percent signs via \`formatLocaleNumber\`, and Arabic wraps the numeric span in Unicode bidi isolates (\`LRI\` + \`NBSP\` around \`±\` + \`PDI\`) so right-to-left layout never flips signs. For example, the registry emits **99.03% ± 0.07% AUROC (3-seed mean)** on CIFAR-10 and **0.8673 ± 0.0230 AUROC (5-fold CV)** on FTI_Zer0P, keeping spread and experimental scope glued to the value.

### 2. AST Source Scanner and Export-Scope Gate

Because Next.js static export builds English HTML while non-English strings ship inside TypeScript translation maps and client JavaScript chunks, \`tools/claims/run-check.mjs\` enforces two complementary passes:

\`\`\`text
Source scan (no build needed)
  ├─ TS/TSX AST (scan-sources.mjs) -> per-locale units (en/de/fr/es/ar)
  ├─ Text manifests -> public/llms.txt, public/llms-full.txt, README.md
  ├─ SVGs -> .github/readme/hero-dark.svg, hero-light.svg
  └─ OG card definitions + SHA-256 lock (og-cards.lock.json)

Export scan (post-build verify-export.mjs)
  ├─ out/**/*.html -> block elements + meta tags + retired-only raw sweep
  ├─ out/_next/static/**/*.js -> retired-only sweep (news headlines blanked)
  └─ out/genie/prompt.json -> rules paragraphs + every knowledge entry
\`\`\`

\`src/lib/claims/read-figures.ts\` normalizes inline HTML/SVG tags (\`<span>\`, \`<tspan>\`, \`<bdi>\`), strips bidi marks and non-breaking spaces, normalizes \`+/-\` to \`±\`, and parses decimal commas or points according to locale thousands-grouping rules (\`9,000\` in English and Arabic vs \`9.000\` in German, French, and Spanish). Numbers adjacent to units (\`%\`, \`pp\`) or metric terms (\`AUROC\`, \`FPR\`, \`accuracy\`, and localized equivalents) are treated as result-looking unless explicitly excused with a reason in \`tools/claims/non-results.json\` (capped at 25 entries).

### 3. Retired Claims, ESLint Boundaries, and OG PNG Locks

Retired metrics live in \`src/lib/claims/retired.ts\` as joined string segments so repository-wide literal searches do not trip on the file itself. \`eslint.config.mjs\` uses \`no-restricted-imports\` to block \`src/components\` and \`src/app\` from importing \`claims/check\`, \`claims/retired\`, or \`claims/read-figures\`—otherwise a minifier could constant-fold retired segments into client bundles and trigger the export scanner.

OpenGraph share cards present a different problem: once rendered into PNGs, pixel text cannot be parsed by regex. \`tools/claims/og-lock.mjs\` writes SHA-256 hashes of both the \`[eyebrow, title, sub, stat]\` tuple and the generated PNG bytes into \`tools/claims/og-cards.lock.json\`. Editing card copy in \`tools/generate-og-images.mjs\` without regenerating the PNGs immediately fails \`stale-og-image\`. Meanwhile, \`tools/claims/baseline.json\` remains empty (\`[]\`), enforced by \`tests/claims/sources.test.ts\`.

## Spec 007: Zero-Leak Cloudflare Worker Chat Proxy

Spec 007 applies the same boundary principle to Genie, the portfolio chatbot: keep prompt policy, model selection, and spend caps on the edge Worker, and verify at build time that prompt rules never leak back into client bundles.

### 1. Selector-Only v2 Requests and Prompt Ownership

\`src/lib/genie/providers.ts\` no longer constructs or transmits a system prompt. Every chat request sends a compact \`v2\` JSON payload: \`version\`, \`turns\` (up to 16 \`user\`/\`assistant\` turns, last turn \`user\`), \`lane\` (\`fast\` or \`deep\`), \`provider\` (\`zai\` or \`groq\`), \`lang\`, \`section\`, \`pathname\`, up to 4 retrieved \`entryIds\`, and \`stream\`.

On the edge (\`worker/lib/handler.js\`), checks run in strict order before any provider API call:

1. **Origin & method check:** Allows the production origin (and localhost only when enabled) and answers \`OPTIONS\` preflight with \`204\`.
2. **Per-client rate limit:** \`clientKey\` hashes IPv4 addresses verbatim and collapses IPv6 addresses to their \`/64\` prefix (normalizing IPv4-mapped IPv6), enforcing 8 requests per minute per Cloudflare location and failing closed (\`503\`) if the rate-limit binding is missing.
3. **Body & schema validation:** Caps payloads at 64000 bytes, \`user\` turns at 2000 characters, and \`assistant\` turns at 8000 characters. \`request.js\` rejects any \`v2\` body containing a \`system\` turn, while unknown \`lang\`, \`section\`, \`pathname\`, or \`entryIds\` fall back to listed defaults rather than echoing client strings.
4. **Prompt composition:** \`prompt-source.js\` fetches \`/genie/prompt.json\` (emitted statically by \`src/app/genie/prompt.json/route.ts\`) with a 2000 ms timeout and 10-minute isolate cache refreshed asynchronously via \`ctx.waitUntil\`, falling back to the generated \`worker/prompt-bundle.js\` if the fetch fails or fails schema validation. \`composePrompt\` inserts retrieved facts using function replacement so \`{{slot}}\`-like strings inside entries are never double-expanded, then caps output at 7500 characters.

### 2. ESLint + Export Bundle Leak Verification

To ensure the client never ships Genie's prompt rules, \`eslint.config.mjs\` enforces a two-hop import boundary: only \`src/lib/genie/prompt-file.ts\` may import \`prompt-rules.ts\`, and only \`src/app/genie/prompt.json/route.ts\` may import \`prompt-file.ts\`. After \`npm run build\`, \`tools/verify-export.mjs\` extracts every rule sentence of at least 40 characters from \`out/genie/prompt.json\` and scans every \`out/_next/static/**/*.js\` bundle via \`tools/genie-rules-leak.mjs\` across raw, JSON-escaped, and \`\\uXXXX\` minifier encodings.

### 3. Durable Object Budgets, Stream Filtering, and Content-Free Telemetry

\`worker/lib/settings.js\` pins \`MODEL_ALLOWLIST\`, token budgets (900 for \`fast\`, 1600 for \`deep\`), temperature, and reasoning effort server-side, ignoring any model or token overrides in incoming requests. Before calling upstream providers, \`handler.js\` checks the \`GENIE_STOP\` secret kill-switch (surviving Wrangler deploys), verifies the provider secret, and calls \`checkBudget\` against a SQLite-backed \`GenieBudget\` Durable Object—one per provider—tracking fixed 5-hour and daily UTC windows (\`zai\`: 100 / 300; \`groq\`: 200 / 600). Because Durable Objects serialize execution, checking and incrementing both windows is atomic and fails closed (\`503\`) if the binding times out after 2000 ms.

\`worker/lib/upstream.js\` sets \`firstByteMs\` (18000 ms) and \`totalMs\` (58000 ms) deadlines measured from request arrival—leaving margin inside the browser's 20 s and 60 s timers—and pipes SSE streams through \`errorEventTransform\`, which decodes only lines containing \`"error"\` or \`\\u\` escapes so provider error payloads are scrubbed into structured codes (\`upstream_error\`, \`upstream_timeout\`, \`budget_exhausted\`, \`rate_limited\`, \`unavailable\`) without leaking secrets or model names. Finally, \`telemetry.js\` writes one Workers Analytics Engine point per validated request (lane, provider, model, outcome, format, prompt source, TTFB, total duration, entry count) with zero visitor text, IP addresses, or user agents.

## Trade-Offs and Honest Limitations

- **Single-locale HTML export:** Because Next.js static export emits English HTML, non-English translations (\`de\`, \`fr\`, \`es\`, \`ar\`) are verified via the TypeScript AST scanner rather than five rendered HTML trees. JSX tiles that split numbers from localized labels rely on either the English HTML scan or \`formatClaim\` migration.
- **Deterministic heuristics vs. prose flexibility:** \`read-figures.ts\` inspects decimal tokens near units or metric terms rather than running semantic NLI. Integer counts or unconventional phrasing outside \`QUALIFIERS\` are not caught automatically, and harmless decimals near metric words require explicit entries in \`non-results.json\`.
- **PoP-local rate limiting vs. global DO latency:** Cloudflare's \`ratelimits\` binding is approximate per edge location, whereas true global spend protection requires one Durable Object round trip per request—adding latency and a fail-closed dependency.
- **Prompt integrity, not secrecy:** Publishing \`/genie/prompt.json\` makes Genie's rules intentionally public and auditable. Keeping rule sentences out of \`_next/static\` JS eliminates client-bundle drift and closes the open-relay path, though multi-turn \`user\`/\`assistant\` history remains untrusted input bounded by length caps and prompt instructions.
- **Manual Worker deployments:** CI checks \`worker/prompt-bundle.js\` parity (\`tests/genie/worker-prompt.test.ts\`) and runs \`worker/chat-proxy.selftest.mjs\` offline with stub providers, while Wrangler deploys remain manual; between Worker releases, production relies on the cached \`prompt.json\` fetch or the prior bundled snapshot.
        `,
      },
      de: {
        title: 'Mehrsprachige Claim-Verifikation und Zero-Leak-LLM-Proxys',
        excerpt:
          'Wie Spec 008 numerische Konsistenz über fünf Sprachen, SVGs, OG-PNG-Locks und llms.txt deterministisch prüft – kombiniert mit Spec 007 für einen Zero-Leak-Cloudflare-Worker-Proxy, Durable-Object-Budgets und inhaltsfreie Telemetrie.',
        tags: ['LLM-Systeme', 'Verifikation', 'Cloudflare Workers', 'TypeScript', 'Static Export', 'i18n'],
        readingTime: '10 Min. Lesezeit',
        faq: [
          {
            question: 'Wie prüft Spec 008 Zahlen über fünf Sprachen hinweg bei einem einsprachigen Static Export?',
            answer:
              'Der statische Next.js-Export erzeugt englisches HTML, während deutsche, französische, spanische und arabische Texte in TypeScript-Maps und Client-Bundles liegen. Spec 008 kombiniert einen TypeScript-AST-Scanner für alle Sprachmaps mit einem Export-Scanner für HTML, JS-Bundles, llms.txt, SVGs und prompt.json.',
          },
          {
            question: 'Warum baut der Cloudflare Worker den System-Prompt selbst zusammen, statt ihn vom Browser anzunehmen?',
            answer:
              'Ein Origin-Header lässt sich außerhalb des Browsers fälschen, sodass ein Proxy mit offenem System-Prompt-Feld zum freien Relay wird. In Spec 007 sendet der Client nur ein v2-Selektor-Payload (Turns, Lane, Provider, Kontext und bis zu 4 Entry-IDs); der Worker komponiert den Prompt serverseitig.',
          },
          {
            question: 'Wie greifen Durable-Object-Budgets und ESLint-Importgrenzen im Fehlerfall?',
            answer:
              'Pro Provider zählt ein SQLite-basiertes GenieBudget Durable Object atomar 5-Stunden- und Tagesfenster in UTC und antwortet bei Limit oder Timeout mit HTTP 503 (Fail-Closed). Zur Build-Zeit halten ESLint no-restricted-imports und verify-export zurückgezogene Kennzahlen sowie Genie-Regelsätze aus den Client-JS-Bundles fern.',
          },
        ],
        content: `
## Zwei stille Fehlerquellen auf statischen KI-Websites

Wenn ein statisches Portfolio ML-Benchmarks zusammen mit einem interaktiven LLM-Assistenten veröffentlicht, entstehen meist zwei unauffällige Zuverlässigkeitslücken:

1. **Zahlen-Drift über Sprachen und Artefakte hinweg:** Eine geänderte Thesis-Kennzahl in einer React-Komponente gerät leicht aus dem Takt mit deutschen oder französischen Übersetzungen, arabischen RTL-Abschnitten, README-SVGs, OpenGraph-PNGs, \`llms.txt\` und Chatbot-Wissenseinträgen – etwa wenn Streuungen oder Qualifier verloren gehen.
2. **Client-seitige System-Prompts hinter einem dünnen CORS-Proxy:** Wenn der Browser die \`system\`-Nachricht zusammenbaut sowie Modell und \`max_tokens\` wählt, kann jedes Skript mit gesetztem \`Origin\`-Header den Worker als offenes Relay auf eigene Provider-Kontingente missbrauchen.

Mit **Spec 008** (\`claims-registry\`) und **Spec 007** (\`worker-hardening\`) löst dieses Repository beide Probleme durch deterministische Build-Gates und strikte Laufzeitgrenzen.

## Spec 008: Deterministische mehrsprachige Claim-Verifikation

Die zentrale Invariante lautet: Quantitative Ergebnisse stammen aus einer einzigen Datendatei (\`src/lib/ood-explorer-data.ts\`) und durchlaufen vor jedem Deployment automatisierte Prüfungen in allen fünf Sprachen (\`en\`, \`de\`, \`fr\`, \`es\`, \`ar\`).

### 1. Registry, abgeleitete Werte und Sprachformatierung

\`src/lib/claims/registry.ts\` trennt belegte Zahlen in zwei Stufen:

- **Benannte Claims (\`CLAIMS\`):** Zentrale Kennzahlen mit exakten Nachkommastellen, Standardabweichungen, Einheiten, erforderlichen Qualifier-IDs (\`QUALIFIERS\`) und Belegverweisen. Abgeleitete Werte wie \`DERIVED.separationGainPp\` und \`DERIVED.externalAurocMean\` werden direkt aus den Quelldaten berechnet statt separat eingetippt.
- **Datenbelegte Werte (\`collectDataNumbers\`):** Alle übrigen Tabellenwerte außerhalb der Plot-Arrays sowie Prozent-Umrechnungen ausschließlich für explizite \`auroc\`-, \`acc\`-, \`fpr95\`-, \`auprc\`- oder \`f1\`-Felder, damit Rauschzeitpläne oder rohe p-Werte niemals als Prozentwerte durchgehen.

\`formatClaim(id, lang, variant)\` formatiert jeden benannten Claim sprachgerecht: Englisch und Spanisch nutzen Dezimalpunkte, Deutsch und Französisch Dezimalkommas mit geschütztem Leerzeichen vor dem Prozentzeichen über \`formatLocaleNumber\`, und Arabisch umschließt den Zahlenblock mit Unicode-Bidi-Isolaten (\`LRI\` + \`NBSP\` um \`±\` + \`PDI\`). So erscheinen etwa **99,03 % ± 0,07 % AUROC (3-Seed-Mittel)** auf CIFAR-10 und **0,8673 ± 0,0230 AUROC (5-fach-CV)** auf FTI_Zer0P überall samt Streuung und Kontext.

### 2. TypeScript-AST-Scan und Export-Gate

Da der statische Next.js-Export englisches HTML erzeugt, während die übrigen Sprachen in TypeScript-Objekten und Client-JS-Bundles liegen, prüft \`tools/claims/run-check.mjs\` zweistufig:

\`\`\`text
Quelltext-Scan (ohne Build)
  ├─ TS/TSX-AST (scan-sources.mjs) -> Einheiten je Sprache (en/de/fr/es/ar)
  ├─ Text-Manifeste -> public/llms.txt, public/llms-full.txt, README.md
  ├─ SVGs -> .github/readme/hero-dark.svg, hero-light.svg
  └─ OG-Karten-Definitionen + SHA-256-Lock (og-cards.lock.json)

Export-Scan (verify-export.mjs nach dem Build)
  ├─ out/**/*.html -> Block-Elemente, Meta-Tags & Raw-Check auf zurückgezogene Werte
  ├─ out/_next/static/**/*.js -> Raw-Check (News-Schlagzeilen ausgeblendet)
  └─ out/genie/prompt.json -> Regelabsätze + alle Wissenseinträge
\`\`\`

\`src/lib/claims/read-figures.ts\` bereinigt Inline-Tags (\`<span>\`, \`<tspan>\`, \`<bdi>\`), entfernt Bidi-Steuerzeichen sowie geschützte Leerzeichen, vereinheitlicht \`+/-\` zu \`±\` und unterscheidet anhand der jeweiligen Tausender-Konvention echte Dezimalzahlen von Anzahlen wie \`9.000\` im Deutschen oder \`9,000\` im Englischen. Zahlen nahe Einheiten (\`%\`, \`pp\`) oder Metriken (\`AUROC\`, \`FPR\`, \`Genauigkeit\` und Übersetzungen) gelten als ergebnisverdächtig, sofern kein begründeter Eintrag in \`tools/claims/non-results.json\` (maximal 25 Einträge) vorliegt.

### 3. Zurückgezogene Werte, ESLint-Grenzen und OG-PNG-Locks

Zurückgezogene Kennzahlen liegen in \`src/lib/claims/retired.ts\` als zusammengesetzte String-Segmente, sodass repo-weite Textsuche nicht an der Prüfdatei selbst anschlägt. \`eslint.config.mjs\` verbietet über \`no-restricted-imports\` allen Dateien unter \`src/components\` und \`src/app\` den Import von \`claims/check\`, \`claims/retired\` oder \`claims/read-figures\`, damit kein Minifier die Segmente in das Client-Bundle faltet.

Bei OpenGraph-Bildern lässt sich gerenderter Pixeltext nicht direkt durchsuchen. Daher speichert \`tools/claims/og-lock.mjs\` SHA-256-Hashes sowohl des JSON-Tupels \`[eyebrow, title, sub, stat]\` als auch der gerenderten PNG-Bytes in \`tools/claims/og-cards.lock.json\`. Wird Text in \`tools/generate-og-images.mjs\` ohne PNG-Neugenerierung geändert, schlägt der Check mit \`stale-og-image\` fehl. Gleichzeitig bleibt \`tools/claims/baseline.json\` leer (\`[]\`), abgesichert durch \`tests/claims/sources.test.ts\`.

## Spec 007: Zero-Leak-Cloudflare-Worker-Proxy

Spec 007 überträgt dasselbe Grenzprinzip auf den Portfolio-Chatbot Genie: Prompt-Regeln, Modellwahl und Ausgabenlimits liegen vollständig im Edge Worker, während Build-Checks verhindern, dass Regelsätze ins Client-Bundle zurückwandern.

### 1. Selektor-basiertes v2-Protokoll und serverseitige Prompt-Komposition

\`src/lib/genie/providers.ts\` erstellt und überträgt keinen System-Prompt mehr. Stattdessen sendet der Client ein kompaktes \`v2\`-JSON mit \`version\`, \`turns\` (maximal 16 \`user\`/\`assistant\`-Nachrichten, letzte Nachricht \`user\`), \`lane\` (\`fast\` oder \`deep\`), \`provider\` (\`zai\` oder \`groq\`), \`lang\`, \`section\`, \`pathname\`, bis zu 4 \`entryIds\` und \`stream\`.

Im Worker (\`worker/lib/handler.js\`) greift vor jedem Upstream-Aufruf eine feste Prüfkette:

1. **Origin- und Methodenprüfung:** Erlaubt nur die Produktions-Origin (sowie optional Localhost) und beantwortet \`OPTIONS\` mit \`204\`.
2. **Client-Rate-Limit:** \`clientKey\` übernimmt IPv4 direkt und fasst IPv6 auf das \`/64\`-Präfix zusammen (inklusive IPv4-mapped IPv6), begrenzt auf 8 Anfragen pro Minute und Standort und schaltet bei fehlendem Binding mit HTTP 503 ab.
3. **Body- und Schema-Validierung:** Begrenzt Bodies auf 64000 Bytes, \`user\`-Turns auf 2000 Zeichen und \`assistant\`-Turns auf 8000 Zeichen. \`request.js\` weist jede \`v2\`-Anfrage mit \`system\`-Rolle zurück; unbekannte Werte für \`lang\`, \`section\`, \`pathname\` oder \`entryIds\` fallen sicher auf bekannte Defaults zurück.
4. **Prompt-Aufbau:** \`prompt-source.js\` lädt \`/genie/prompt.json\` (statisch erzeugt durch \`src/app/genie/prompt.json/route.ts\`) mit einem 2000-ms-Timeout und 10-Minuten-Cache samt Hintergrund-Refresh über \`ctx.waitUntil\`. Bei Fehlern greift das generierte \`worker/prompt-bundle.js\`. \`composePrompt\` setzt Einträge per Ersetzungsfunktion ein (damit \`{{slot}}\`-Muster in Texten nie expandiert werden) und kappt bei 7500 Zeichen.

### 2. ESLint- und Bundle-Leak-Prüfung

Damit keine Prompt-Regelsätze im Frontend landen, erzwingt \`eslint.config.mjs\` eine zweistufige Importgrenze: Nur \`src/lib/genie/prompt-file.ts\` darf \`prompt-rules.ts\` importieren, und nur \`src/app/genie/prompt.json/route.ts\` darf \`prompt-file.ts\` importieren. Nach \`npm run build\` extrahiert \`tools/verify-export.mjs\` alle Regelsätze ab 40 Zeichen aus \`out/genie/prompt.json\` und prüft über \`tools/genie-rules-leak.mjs\` jedes \`out/_next/static/**/*.js\`-Bundle auf Klartext-, JSON- und \`\\uXXXX\`-Varianten.

### 3. Durable-Object-Budgets, Stream-Filter und inhaltsfreie Telemetrie

\`worker/lib/settings.js\` legt \`MODEL_ALLOWLIST\`, Token-Limits (900 für \`fast\`, 1600 für \`deep\`), Temperatur und Reasoning-Effort serverseitig fest und ignoriert entsprechende Client-Felder. Vor dem Upstream-Call prüft \`handler.js\` den \`GENIE_STOP\`-Secret-Schalter (der Deployments überlebt), den Provider-Key sowie \`checkBudget\` über ein SQLite-gestütztes \`GenieBudget\` Durable Object je Provider für feste 5-Stunden- und UTC-Tagesfenster (\`zai\`: 100 / 300; \`groq\`: 200 / 600). Da Durable Objects sequenziell ausführen, erfolgen Prüfung und Inkrement atomar und schließen bei Timeout nach 2000 ms sicher mit HTTP 503.

\`worker/lib/upstream.js\` setzt Timeouts für das erste Byte (18000 ms) und die Gesamtdauer (58000 ms) ab Anfrageeingang – sauber innerhalb der 20-s- und 60-s-Fristen des Clients – und filtert SSE-Streams durch \`errorEventTransform\`. Nur Zeilen mit \`"error"\` oder \`\\u\` werden geparst, sodass Provider-Fehlerkörper nie unkontrolliert durchgereicht werden, sondern als feste Fehlercodes (\`upstream_error\`, \`upstream_timeout\`, \`budget_exhausted\`, \`rate_limited\`, \`unavailable\`) enden. \`telemetry.js\` schreibt pro validierter Anfrage genau einen Punkt in Workers Analytics Engine – ausschließlich Zähler, Status, Modell, Format und Latenzen, ohne Nachrichtentext, IP-Adresse oder User-Agent.

## Abwägungen und ehrliche Grenzen

- **Einsprachiges Export-HTML:** Da der Next.js-Export HTML nur auf Englisch ausgibt, stützt sich die Prüfung von \`de\`, \`fr\`, \`es\` und \`ar\` auf den TypeScript-AST-Scan statt auf fünf gerenderte HTML-Bäume. JSX-Kacheln mit getrennt gerenderten Labels verlassen sich auf den englischen HTML-Scan oder die Umstellung auf \`formatClaim\`.
- **Regelbasierte Extraktion statt Semantik-Modell:** \`read-figures.ts\` prüft Dezimaltokens im Kontext von Einheiten und Metriken deterministisch, erkennt aber keine freien Umschreibungen außerhalb von \`QUALIFIERS\`; harmlose Dezimalzahlen neben Metrikwörtern erfordern bewusste Ausnahmen in \`non-results.json\`.
- **PoP-lokale Limits vs. globale DO-Latenz:** Das Cloudflare-\`ratelimits\`-Binding zählt näherungsweise pro Edge-Standort; globale Kontingente erfordern einen Durable-Object-Roundtrip pro Anfrage inklusive Fail-Closed-Abhängigkeit.
- **Integrität statt Geheimhaltung:** Da \`/genie/prompt.json\` öffentlich ausgeliefert wird, sind Genies Regeln bewusst einsehbar. Der Verzicht auf Regeln in \`_next/static\` verhindert Client-Drift und offene Relay-Nutzung, während mehrstufige \`user\`/\`assistant\`-Verläufe weiterhin unbeglaubigter Input bleiben, der durch Längenlimits und Prompt-Hierarchie begrenzt wird.
- **Manuelles Worker-Deployment:** Die CI prüft die Parität von \`worker/prompt-bundle.js\` (\`tests/genie/worker-prompt.test.ts\`) sowie \`worker/chat-proxy.selftest.mjs\` offline mit Stubs, doch der Wrangler-Rollout bleibt manuell; dazwischen arbeitet der Worker mit dem 10-Minuten-Cache von \`prompt.json\` oder dem zuletzt gebündelten Stand.
        `,
      },
      fr: {
        title: 'Vérification multilingue des métriques et proxies LLM sans fuite',
        excerpt:
          "Comment Spec 008 garantit l'intégrité des chiffres sur cinq langues, SVG, verrous PNG OpenGraph et llms.txt, combiné à Spec 007 pour un proxy Cloudflare Worker sans fuite, des budgets Durable Object et une télémétrie sans contenu.",
        tags: ['Systèmes LLM', 'Vérification', 'Cloudflare Workers', 'TypeScript', 'Export statique', 'i18n'],
        readingTime: '10 min de lecture',
        faq: [
          {
            question: 'Comment Spec 008 vérifie-t-il cinq langues sur un export statique généré en anglais ?',
            answer:
              "L'export statique Next.js produit du HTML en anglais, tandis que les versions allemande, française, espagnole et arabe résident dans des objets TypeScript et les bundles clients. Spec 008 associe un scanner AST TypeScript sur chaque langue à un scanner d'export sur HTML, JS, llms.txt, SVG et prompt.json.",
          },
          {
            question: 'Pourquoi le Cloudflare Worker compose-t-il lui-même le prompt système au lieu de le recevoir du navigateur ?',
            answer:
              "Une vérification de l'en-tête Origin peut être forgée hors navigateur, transformant un proxy acceptant un prompt système en relais ouvert. Dans Spec 007, le client envoie uniquement un payload sélecteur v2 (tours, voie, fournisseur, contexte et jusqu'à 4 identifiants), et le Worker assemble le prompt.",
          },
          {
            question: 'Comment les budgets Durable Object et les règles ESLint échouent-ils de manière sûre ?',
            answer:
              "Chaque fournisseur dispose d'un Durable Object GenieBudget sur SQLite qui compte de façon atomique les fenêtres UTC de 5 heures et quotidiennes, renvoyant HTTP 503 si le plafond est atteint ou expire. Au build, ESLint no-restricted-imports et verify-export excluent métriques retirées et règles Genie des bundles clients.",
          },
        ],
        content: `
## Deux failles silencieuses sur les sites IA statiques

Lorsqu'un portfolio statique publie des résultats ML et un assistant LLM interactif, deux défauts apparaissent facilement sans garde-fou automatisé :

1. **Dérive des métriques selon la langue et le support :** Une valeur modifiée dans un composant React diverge vite des traductions allemande ou française, des blocs RTL arabes, des SVG du README, des images OpenGraph, de \`llms.txt\` et de la base du chatbot — en perdant l'écart-type ou le qualificatif expérimental.
2. **Prompts système côté client derrière un simple proxy CORS :** Si le navigateur construit le message \`system\`, choisit le modèle et fixe \`max_tokens\`, n'importe quel script envoyant un en-tête \`Origin\` détourne le Worker comme relais ouvert sur vos quotas.

À travers **Spec 008** (\`claims-registry\`) et **Spec 007** (\`worker-hardening\`), ce dépôt traite les deux problèmes par des contrôles déterministes au build et des frontières strictes à l'exécution.

## Spec 008 : vérification multilingue déterministe des métriques

L'invariant central tient en une règle : chaque résultat provient d'un unique module (\`src/lib/ood-explorer-data.ts\`) et passe un contrôle automatisé dans les cinq langues (\`en\`, \`de\`, \`fr\`, \`es\`, \`ar\`) avant mise en ligne.

### 1. Registre, valeurs dérivées et formatage localisé

\`src/lib/claims/registry.ts\` sépare les nombres validés en deux niveaux :

- **Métriques nommées (\`CLAIMS\`) :** Résultats phares avec précision exacte, écart-type, unité, qualificatifs requis (\`QUALIFIERS\`) et référence de preuve. Les valeurs dérivées comme \`DERIVED.separationGainPp\` et \`DERIVED.externalAurocMean\` sont calculées directement depuis le fichier de données.
- **Valeurs adossées aux données (\`collectDataNumbers\`) :** Autres constantes hors tableaux de courbes et conversions en pourcentage réservées aux champs explicites \`auroc\`, \`acc\`, \`fpr95\`, \`auprc\` ou \`f1\`, afin d'éviter qu'un planning de bruit ou une p-value ne soit confondu avec un score.

\`formatClaim(id, lang, variant)\` uniformise l'affichage : point décimal en anglais et espagnol, virgule décimale avec espace avant le signe pourcent en allemand et français via \`formatLocaleNumber\`, et isolats bidirectionnels Unicode en arabe (\`LRI\` + \`NBSP\` autour de \`±\` + \`PDI\`). Ainsi, le registre produit **99,03 % ± 0,07 % AUROC (moyenne 3 seeds)** sur CIFAR-10 et **0,8673 ± 0,0230 AUROC (VC 5 plis)** sur FTI_Zer0P avec leur contexte inséparable.

### 2. Scanner AST des sources et contrôle de l'export statique

Comme l'export statique Next.js ne génère le HTML qu'en anglais tandis que les autres langues vivent dans les dictionnaires TypeScript et les bundles JS, \`tools/claims/run-check.mjs\` exécute deux passes :

\`\`\`text
Analyse des sources (sans build)
  ├─ AST TS/TSX (scan-sources.mjs) -> unités par langue (en/de/fr/es/ar)
  ├─ Manifestes texte -> public/llms.txt, public/llms-full.txt, README.md
  ├─ SVG -> .github/readme/hero-dark.svg, hero-light.svg
  └─ Cartes OG + empreintes SHA-256 (og-cards.lock.json)

Analyse de l'export (verify-export.mjs après build)
  ├─ out/**/*.html -> blocs HTML, balises meta et balayage des valeurs retirées
  ├─ out/_next/static/**/*.js -> valeurs retirées (titres de news masqués)
  └─ out/genie/prompt.json -> paragraphes de règles + toutes les fiches
\`\`\`

\`src/lib/claims/read-figures.ts\` nettoie les balises en ligne (\`<span>\`, \`<tspan>\`, \`<bdi>\`), supprime les marques bidi et espaces insécables, convertit \`+/-\` en \`±\` et distingue les séparateurs de milliers (\`9.000\` en allemand, français ou espagnol vs \`9,000\` en anglais et arabe) des véritables décimales. Tout nombre décimal proche d'une unité (\`%\`, \`pp\`) ou d'un mot-clé métrique (\`AUROC\`, \`FPR\`, \`précision\`, etc.) doit être enregistré ou justifié dans \`tools/claims/non-results.json\` (plafonné à 25 entrées).

### 3. Métriques retirées, garde-fous ESLint et verrouillage des PNG OG

Les valeurs retirées sont stockées dans \`src/lib/claims/retired.ts\` sous forme de segments concaténés pour ne pas déclencher une recherche littérale sur le fichier lui-même. \`eslint.config.mjs\` interdit via \`no-restricted-imports\` aux dossiers \`src/components\` et \`src/app\` d'importer \`claims/check\`, \`claims/retired\` ou \`claims/read-figures\`, empêchant le minificateur de réassembler ces segments dans le JS client.

Pour les cartes OpenGraph, le texte pixellisé d'un PNG ne peut pas être inspecté par expression régulière. \`tools/claims/og-lock.mjs\` enregistre dans \`tools/claims/og-cards.lock.json\` le hash SHA-256 du tuple \`[eyebrow, title, sub, stat]\` et celui des octets PNG. Toute retouche dans \`tools/generate-og-images.mjs\` sans régénération provoque l'erreur \`stale-og-image\`. Le fichier \`tools/claims/baseline.json\` reste vide (\`[]\`), vérifié par \`tests/claims/sources.test.ts\`.

## Spec 007 : proxy Cloudflare Worker sans fuite

Spec 007 applique la même frontière à Genie, l'assistant du portfolio : la politique du prompt, le choix du modèle et les plafonds d'usage résident côté Worker, avec une vérification post-build garantissant l'absence de règles dans le JS client.

### 1. Protocole v2 par sélecteurs et composition côté Worker

\`src/lib/genie/providers.ts\` n'envoie plus aucun prompt système. Chaque requête transmet une charge \`v2\` minimale : \`version\`, \`turns\` (16 tours \`user\`/\`assistant\` maximum, dernier tour \`user\`), \`lane\` (\`fast\` ou \`deep\`), \`provider\` (\`zai\` ou \`groq\`), \`lang\`, \`section\`, \`pathname\`, jusqu'à 4 \`entryIds\`, et \`stream\`.

Dans \`worker/lib/handler.js\`, les contrôles s'enchaînent dans un ordre strict :

1. **Origine et méthode :** N'accepte que l'origine de production (et localhost uniquement si activé), avec réponse \`204\` aux requêtes \`OPTIONS\`.
2. **Limitation par client :** \`clientKey\` conserve les adresses IPv4 et regroupe IPv6 par préfixe \`/64\` (en normalisant IPv4-mapped IPv6), limitant à 8 requêtes par minute et par point de présence Cloudflare, et échouant fermé (\`503\`) si le binding manque.
3. **Validation taille et schéma :** Plafonne le corps à 64000 octets, les tours \`user\` à 2000 caractères et \`assistant\` à 8000. \`request.js\` rejette tout tour \`system\` en \`v2\` et ramène \`lang\`, \`section\`, \`pathname\` ou \`entryIds\` inconnus vers les valeurs publiées par défaut.
4. **Composition du prompt :** \`prompt-source.js\` récupère \`/genie/prompt.json\` (produit statiquement par \`src/app/genie/prompt.json/route.ts\`) avec un timeout de 2000 ms et un cache de 10 minutes rafraîchi en arrière-plan via \`ctx.waitUntil\`, en repliant sur le fichier généré \`worker/prompt-bundle.js\` en cas d'échec. \`composePrompt\` remplit chaque emplacement via fonction de rappel (sans jamais ré-interpréter un \`{{slot}}\` présent dans un texte) et tronque à 7500 caractères.

### 2. ESLint et détection de fuites dans le bundle exporté

Pour éviter toute réintroduction des règles côté navigateur, \`eslint.config.mjs\` impose un chemin d'import à sens unique : seul \`prompt-file.ts\` importe \`prompt-rules.ts\`, et seule la route \`prompt.json\` importe \`prompt-file.ts\`. Après \`npm run build\`, \`tools/verify-export.mjs\` extrait chaque phrase de règle d'au moins 40 caractères depuis \`out/genie/prompt.json\` et inspecte tous les fichiers \`out/_next/static/**/*.js\` via \`tools/genie-rules-leak.mjs\` (formes brutes, échappées JSON et \`\\uXXXX\`).

### 3. Budgets Durable Object, filtrage SSE et télémétrie sans contenu

\`worker/lib/settings.js\` impose côté serveur \`MODEL_ALLOWLIST\`, les budgets de tokens (900 en \`fast\`, 1600 en \`deep\`), la température et l'effort de raisonnement, en ignorant toute valeur envoyée par le client. Avant d'appeler un fournisseur, \`handler.js\` vérifie le secret \`GENIE_STOP\` (persistant entre déploiements), la clé API et \`checkBudget\` auprès d'un Durable Object \`GenieBudget\` adossé à SQLite par fournisseur pour les fenêtres UTC fixes de 5 heures et journalières (\`zai\` : 100 / 300 ; \`groq\` : 200 / 600). L'exécution sérialisée rend vérification et incrément atomiques, avec repli sûr en \`503\` si le Durable Object dépasse 2000 ms.

\`worker/lib/upstream.js\` applique des délais de 18000 ms (premier octet) et 58000 ms (total) mesurés dès réception de la requête — en deçà des seuils de 20 s et 60 s du client — et passe le flux SSE dans \`errorEventTransform\`, qui ne parse que les lignes contenant \`"error"\` ou \`\\u\` afin de remplacer toute erreur brute par un code standard (\`upstream_error\`, \`upstream_timeout\`, \`budget_exhausted\`, \`rate_limited\`, \`unavailable\`). Enfin, \`telemetry.js\` enregistre un point Workers Analytics Engine par requête validée sans jamais stocker de texte, d'adresse IP ni de User-Agent.

## Compromis et limites assumées

- **Export HTML monolingue :** L'export statique Next.js n'émettant que le HTML anglais, les quatre autres langues reposent sur le scanner AST TypeScript plutôt que sur cinq arbres HTML complets ; les tuiles JSX séparant nombre et libellé dépendent du scan HTML anglais ou d'une migration vers \`formatClaim\`.
- **Heuristiques déterministes plutôt que jugement sémantique :** \`read-figures.ts\` repère les décimales associées à des unités ou termes métriques : il ne détecte pas des reformulations libres hors \`QUALIFIERS\`, et toute décimale bénigne près d'un terme métrique exige une justification explicite dans \`non-results.json\`.
- **Limitation locale vs latence globale du DO :** Le binding \`ratelimits\` opère de façon approximative par PoP Cloudflare, tandis que le plafond global impose un aller-retour Durable Object par requête avec dépendance fail-closed.
- **Intégrité plutôt que secret :** Publier \`/genie/prompt.json\` rend les règles publiques par choix. Exclure ces phrases de \`_next/static\` supprime la dérive et ferme le relais arbitraire, mais l'historique \`user\`/\`assistant\` reste une entrée non fiable encadrée par les bornes de taille et la hiérarchie du prompt.
- **Déploiement manuel du Worker :** La CI vérifie la parité de \`worker/prompt-bundle.js\` (\`tests/genie/worker-prompt.test.ts\`) et exécute \`worker/chat-proxy.selftest.mjs\` hors ligne avec des bouchons, mais la publication Wrangler reste manuelle ; entre deux mises à jour, le Worker s'appuie sur le cache de 10 minutes de \`prompt.json\` ou son dernier bundle embarqué.
        `,
      },
      es: {
        title: 'Verificación multilingüe de métricas y proxies LLM sin fugas',
        excerpt:
          'Cómo Spec 008 aplica verificación determinista de cifras en cinco idiomas, SVG, bloqueos PNG OpenGraph y llms.txt, junto con Spec 007: un proxy Cloudflare Worker sin fugas, presupuestos en Durable Objects y telemetría sin contenido.',
        tags: ['Sistemas LLM', 'Verificación', 'Cloudflare Workers', 'TypeScript', 'Exportación estática', 'i18n'],
        readingTime: '10 min de lectura',
        faq: [
          {
            question: '¿Cómo verifica Spec 008 cinco idiomas en una exportación estática generada en inglés?',
            answer:
              'La exportación estática de Next.js emite HTML en inglés, mientras que alemán, francés, español y árabe viven en mapas TypeScript y bundles de cliente. Spec 008 combina un escáner AST de TypeScript sobre todos los mapas con un escáner de exportación sobre HTML, JS, llms.txt, SVG y prompt.json.',
          },
          {
            question: '¿Por qué el Cloudflare Worker compone el prompt del sistema en lugar de aceptarlo desde el navegador?',
            answer:
              'Comprobar la cabecera Origin se puede falsificar fuera del navegador, convirtiendo un proxy con campo de prompt del sistema en un repetidor abierto. En Spec 007, el cliente envía solo un payload selector v2 (turnos, vía, proveedor, contexto y hasta 4 IDs) y el Worker compone el prompt.',
          },
          {
            question: '¿Cómo fallan de forma segura los presupuestos en Durable Objects y las reglas de ESLint?',
            answer:
              'Cada proveedor usa un Durable Object GenieBudget sobre SQLite para contar atómicamente ventanas UTC de 5 horas y diarias, devolviendo HTTP 503 si se agota el límite o hay timeout. En compilación, ESLint no-restricted-imports y verify-export bloquean cifras retiradas y reglas de Genie en los bundles JS.',
          },
        ],
        content: `
## Dos fallos silenciosos en sitios estáticos de IA

Cuando un portafolio estático publica métricas experimentales junto a un asistente LLM interactivo, suelen surgir dos grietas silenciosas:

1. **Deriva numérica entre idiomas y artefactos:** Una cifra actualizada en un componente React pierde sincronía con traducciones al alemán o francés, bloques RTL árabes, SVG del README, imágenes OpenGraph, \`llms.txt\` y entradas del chatbot, omitiendo desviaciones o calificadores metodológicos.
2. **Prompts del sistema en el cliente tras un proxy CORS ligero:** Si el navegador arma el mensaje \`system\`, elige el modelo y fija \`max_tokens\`, cualquier script que falsifique la cabecera \`Origin\` convierte el Worker en un repetidor abierto contra tu cuota.

Con **Spec 008** (\`claims-registry\`) y **Spec 007** (\`worker-hardening\`), este repositorio resuelve ambos problemas mediante puertas deterministas de compilación y fronteras estrictas en ejecución.

## Spec 008: verificación multilingüe determinista de cifras

La invariante central es directa: toda métrica nace de un único módulo de datos (\`src/lib/ood-explorer-data.ts\`) y supera comprobaciones automáticas en los cinco idiomas (\`en\`, \`de\`, \`fr\`, \`es\`, \`ar\`) antes del despliegue.

### 1. Registro, valores derivados y formato por idioma

\`src/lib/claims/registry.ts\` divide los valores respaldados en dos niveles:

- **Métricas nombradas (\`CLAIMS\`):** Resultados principales con precisión decimal exacta, dispersión, unidades, calificadores obligatorios (\`QUALIFIERS\`) y referencia de evidencia. Valores derivados como \`DERIVED.separationGainPp\` y \`DERIVED.externalAurocMean\` se calculan en código directamente desde los datos fuente.
- **Valores respaldados por datos (\`collectDataNumbers\`):** El resto de constantes fuera de los arrays de gráficas y las conversiones porcentuales restringidas a campos explícitos \`auroc\`, \`acc\`, \`fpr95\`, \`auprc\` o \`f1\`, evitando que planificaciones de ruido o p-valores pasen por porcentajes de resultado.

\`formatClaim(id, lang, variant)\` adapta cada métrica a su idioma: punto decimal en inglés y español, coma decimal con espacio antes del porcentaje en alemán y francés mediante \`formatLocaleNumber\`, y aislamientos bidireccionales Unicode en árabe (\`LRI\` + \`NBSP\` alrededor de \`±\` + \`PDI\`). Así se emiten **99.03% ± 0.07% AUROC (media de 3 seeds)** en CIFAR-10 y **0.8673 ± 0.0230 AUROC (CV de 5 pliegues)** en FTI_Zer0P conservando siempre su alcance y dispersión.

### 2. Escáner AST de fuentes y puerta de exportación

Como la exportación estática de Next.js genera HTML en inglés y los demás idiomas viajan en mapas TypeScript y bundles JS, \`tools/claims/run-check.mjs\` ejecuta dos pasadas complementarias:

\`\`\`text
Escaneo de fuentes (sin compilar)
  ├─ AST TS/TSX (scan-sources.mjs) -> unidades por idioma (en/de/fr/es/ar)
  ├─ Manifiestos de texto -> public/llms.txt, public/llms-full.txt, README.md
  ├─ SVG -> .github/readme/hero-dark.svg, hero-light.svg
  └─ Definiciones OG + bloqueo SHA-256 (og-cards.lock.json)

Escaneo de exportación (verify-export.mjs tras compilar)
  ├─ out/**/*.html -> bloques HTML, meta tags y barrido de cifras retiradas
  ├─ out/_next/static/**/*.js -> barrido de cifras retiradas (noticias ocultadas)
  └─ out/genie/prompt.json -> párrafos de reglas + cada entrada de conocimiento
\`\`\`

\`src/lib/claims/read-figures.ts\` limpia etiquetas en línea (\`<span>\`, \`<tspan>\`, \`<bdi>\`), elimina marcas bidi y espacios duros, normaliza \`+/-\` a \`±\` y distingue separadores de miles (\`9.000\` en español, alemán o francés frente a \`9,000\` en inglés y árabe) de decimales reales. Cualquier decimal cercano a unidades (\`%\`, \`pp\`) o términos métricos (\`AUROC\`, \`FPR\`, \`exactitud\`, etc.) debe estar registrado o justificado en \`tools/claims/non-results.json\` (máximo 25 entradas).

### 3. Cifras retiradas, límites ESLint y bloqueos PNG OpenGraph

Las cifras retiradas residen en \`src/lib/claims/retired.ts\` como segmentos concatenados para que las búsquedas globales no fallen sobre el propio archivo. \`eslint.config.mjs\` usa \`no-restricted-imports\` para impedir que \`src/components\` y \`src/app\` importen \`claims/check\`, \`claims/retired\` o \`claims/read-figures\`, evitando que el minificador reconstruya esos literales dentro del JS cliente.

En las tarjetas OpenGraph, el texto ya renderizado en PNG no puede analizarse con expresiones regulares. \`tools/claims/og-lock.mjs\` guarda hashes SHA-256 tanto de la tupla \`[eyebrow, title, sub, stat]\` como de los bytes PNG generados en \`tools/claims/og-cards.lock.json\`. Editar una tarjeta en \`tools/generate-og-images.mjs\` sin regenerar sus PNG falla con \`stale-og-image\`. Al mismo tiempo, \`tools/claims/baseline.json\` permanece vacío (\`[]\`), asegurado por \`tests/claims/sources.test.ts\`.

## Spec 007: proxy Cloudflare Worker sin fugas

Spec 007 aplica la misma frontera al asistente Genie: el prompt, la selección de modelos y los topes de uso viven exclusivamente en el Worker, mientras la compilación verifica que ninguna regla regrese al bundle del navegador.

### 1. Protocolo v2 basado en selectores y composición en el borde

\`src/lib/genie/providers.ts\` ya no construye ni envía prompts del sistema. Cada petición envía una carga \`v2\` estricta: \`version\`, \`turns\` (hasta 16 turnos \`user\`/\`assistant\`, con último turno \`user\`), \`lane\` (\`fast\` o \`deep\`), \`provider\` (\`zai\` o \`groq\`), \`lang\`, \`section\`, \`pathname\`, hasta 4 \`entryIds\` y \`stream\`.

En \`worker/lib/handler.js\`, la secuencia de validación precede a cualquier llamada externa:

1. **Origen y método:** Solo admite el origen de producción (y localhost únicamente cuando se habilita), respondiendo \`204\` a \`OPTIONS\`.
2. **Límite por cliente:** \`clientKey\` conserva direcciones IPv4 y agrupa IPv6 por prefijo \`/64\` (normalizando IPv4 mapeado), imponiendo 8 peticiones por minuto por ubicación de Cloudflare y fallando cerrado (\`503\`) si falta el binding.
3. **Tamaño y esquema:** Limita el cuerpo a 64000 bytes, turnos \`user\` a 2000 caracteres y \`assistant\` a 8000. \`request.js\` rechaza cualquier turno \`system\` en \`v2\` y corrige valores desconocidos de \`lang\`, \`section\`, \`pathname\` o \`entryIds\` usando los valores publicados por defecto.
4. **Composición del prompt:** \`prompt-source.js\` descarga \`/genie/prompt.json\` (generado estáticamente en \`src/app/genie/prompt.json/route.ts\`) con timeout de 2000 ms y caché en memoria de 10 minutos refrescada con \`ctx.waitUntil\`, recurriendo al archivo generado \`worker/prompt-bundle.js\` si falla. \`composePrompt\` inserta entradas mediante función de reemplazo para no expandir textos tipo \`{{slot}}\` y recorta a 7500 caracteres.

### 2. ESLint y verificación de fugas en bundles

Para impedir que las reglas viajen al cliente, \`eslint.config.mjs\` impone dos saltos obligatorios: solo \`prompt-file.ts\` importa \`prompt-rules.ts\` y solo la ruta \`prompt.json\` importa \`prompt-file.ts\`. Tras \`npm run build\`, \`tools/verify-export.mjs\` extrae cada oración de regla de al menos 40 caracteres desde \`out/genie/prompt.json\` y examina todos los archivos \`out/_next/static/**/*.js\` mediante \`tools/genie-rules-leak.mjs\` en sus variantes planas, escapadas JSON y \`\\uXXXX\`.

### 3. Presupuestos en Durable Objects, filtrado SSE y telemetría sin contenido

\`worker/lib/settings.js\` fija en el servidor \`MODEL_ALLOWLIST\`, límites de tokens (900 en \`fast\`, 1600 en \`deep\`), temperatura y esfuerzo de razonamiento, ignorando cualquier parámetro enviado por el cliente. Antes de contactar proveedores, \`handler.js\` comprueba el interruptor secreto \`GENIE_STOP\` (que sobrevive a despliegues), la clave del proveedor y \`checkBudget\` contra un Durable Object \`GenieBudget\` respaldado por SQLite por proveedor para ventanas UTC fijas de 5 horas y diarias (\`zai\`: 100 / 300; \`groq\`: 200 / 600). La ejecución serializada garantiza atomicidad y falla cerrado (\`503\`) tras un timeout de 2000 ms.

\`worker/lib/upstream.js\` aplica plazos de 18000 ms al primer byte y 58000 ms totales desde la llegada de la petición —por debajo de los topes de 20 s y 60 s del cliente— y filtra los flujos SSE mediante \`errorEventTransform\`, decodificando solo líneas con \`"error"\` o \`\\u\` para devolver códigos estructurados (\`upstream_error\`, \`upstream_timeout\`, \`budget_exhausted\`, \`rate_limited\`, \`unavailable\`) sin exponer cuerpos del proveedor ni nombres de modelos. Por último, \`telemetry.js\` registra un punto en Workers Analytics Engine por petición validada sin guardar mensajes, IPs ni agentes de usuario.

## Decisiones de compromiso y limitaciones reales

- **Exportación HTML en un solo idioma:** Como Next.js exporta HTML en inglés, alemán, francés, español y árabe se verifican mediante el escáner AST de TypeScript y no con cinco árboles HTML; las tarjetas JSX que separan cifra y etiqueta dependen del escaneo HTML en inglés o de migrar a \`formatClaim\`.
- **Heurísticas deterministas frente a comprensión semántica:** \`read-figures.ts\` evalúa decimales junto a unidades o términos métricos, por lo que no detecta paráfrasis fuera de \`QUALIFIERS\`, y los decimales inocentes cerca de métricas requieren entradas justificadas en \`non-results.json\`.
- **Límite local por PoP frente a latencia global del DO:** El binding \`ratelimits\` es aproximado por ubicación de borde, mientras que el control global exige un viaje al Durable Object por petición con dependencia fail-closed.
- **Integridad de reglas, no confidencialidad:** Publicar \`/genie/prompt.json\` hace explícitamente visibles las reglas de Genie; mantenerlas fuera de \`_next/static\` elimina la deriva del cliente y cierra el repetidor abierto, aunque los turnos previos \`user\`/\`assistant\` siguen siendo entrada no confiable acotada por límites de longitud e instrucciones.
- **Despliegue manual del Worker:** CI valida la paridad de \`worker/prompt-bundle.js\` (\`tests/genie/worker-prompt.test.ts\`) y ejecuta \`worker/chat-proxy.selftest.mjs\` sin red usando dobles, pero desplegar con Wrangler sigue siendo manual; entre versiones, el Worker depende de la caché de 10 minutos de \`prompt.json\` o de su última copia empaquetada.
        `,
      },
      ar: {
        title: 'التحقق متعدد اللغات من الادعاءات الرقمية ووكلاء LLM بلا تسريب',
        excerpt:
          'كيف يفرض Spec 008 اتساق الأرقام عبر خمس لغات وملفات SVG وأقفال صور OpenGraph وllms.txt، مقترناً ببنية Spec 007 لبروكسي Cloudflare Worker بلا تسريب وميزانيات Durable Objects وقياس أداء خالٍ من المحتوى.',
        tags: ['أنظمة LLM', 'التحقق', 'Cloudflare Workers', 'TypeScript', 'التصدير الساكن', 'i18n'],
        readingTime: '10 دقائق قراءة',
        faq: [
          {
            question: 'كيف يتحقق Spec 008 من الأرقام بخمس لغات في تصدير ساكن يُبنى بالإنجليزية؟',
            answer:
              'ينتج التصدير الساكن لـ Next.js صفحات HTML بالإنجليزية بينما تبقى نصوص الألمانية والفرنسية والإسبانية والعربية داخل خرائط TypeScript وحزم المتصفح. يجمع Spec 008 بين ماسح AST لـ TypeScript عبر كل اللغات وماسح التصدير لـ HTML وحزم JS وllms.txt وSVG وprompt.json.',
          },
          {
            question: 'لماذا يؤلف Cloudflare Worker موجه النظام بنفسه بدلاً من استلامه من المتصفح؟',
            answer:
              'يمكن تزوير ترويسة Origin خارج المتصفح، ما يحوّل أي بروكسي يقبل موجه نظام إلى مرحّل مفتوح. في Spec 007 يرسل العميل حمولة v2 تحتوي فقط على المحادثة والمسار والمزود والسياق وحتى 4 معرفات، بينما يؤلف العامل الموجه خادمياً.',
          },
          {
            question: 'كيف تفشل ميزانيات Durable Objects وقيود ESLint بشكل آمن عند الخطأ؟',
            answer:
              'يعتمد كل مزود على كائن GenieBudget Durable Object مدعوم بـ SQLite لحساب نوافذ 5 ساعات واليوم بتوقيت UTC ذرياً، ويعيد HTTP 503 عند نفاد الميزانية أو انتهاء المهلة. وعند البناء تمنع قواعد ESLint no-restricted-imports وأداة verify-export تسرب الأرقام المتقاعدة أو جمل قواعد Genie لحزم المتصفح.',
          },
        ],
        content: `
## ثغرتا موثوقية صامتتان في مواقع الذكاء الاصطناعي الساكنة

عندما ينشر موقع تعريفي ساكن نتائج تجارب تعلم الآلة إلى جانب مساعد محادثة يعتمد على نماذج اللغة، تتسلل ثغرتان بهدوء مع تطور الموقع:

1. **انجراف الأرقام عبر اللغات والملفات:** يتغيّر رقم نتيجة في مكون React واحد فيخرج عن التزامن مع الترجمات الألمانية والفرنسية والإسبانية ونصوص العربية من اليمين إلى اليسار، أو ملفات SVG وبطاقات OpenGraph و\`llms.txt\` وقاعدة معرفة المساعد — مع سقوط الانحراف المعياري أو قيد التجربة.
2. **توليد موجه النظام في المتصفح خلف بروكسي CORS رقيق:** إذا كان المتصفح يبني رسالة \`system\` ويختار النموذج و\`max_tokens\`، فإن أي سكربت يمرر ترويسة \`Origin\` يحوّل العامل إلى مرحّل مفتوح يستهلك حصتك البرمجية.

يعالج هذا المستودع المشكلتين عبر **Spec 008** (\`claims-registry\`) و**Spec 007** (\`worker-hardening\`) باستخدام بوابات بناء حتمية وحدود تنفيذ صارمة.

## Spec 008: التحقق الحتمي متعدد اللغات من الادعاءات الرقمية

القاعدة الأساسية بسيطة: تصدر الأرقام العلمية من وحدة بيانات واحدة (\`src/lib/ood-explorer-data.ts\`) وتخضع لفحوصات آلية في اللغات الخمس (\`en\` و\`de\` و\`fr\` و\`es\` و\`ar\`) قبل أي نشر.

### 1. السجل والقيم المشتقة والتنسيق المحلي

يقسّم \`src/lib/claims/registry.ts\` الأرقام الموثقة إلى طبقتين:

- **الادعاءات المسماة (\`CLAIMS\`):** النتائج الرئيسية بدقتها العشرية الكاملة، والانحراف المعياري، والوحدة، والمحددات المطلوبة (\`QUALIFIERS\`)، ومرجع الإثبات. كما تُحسب القيم المشتقة مثل \`DERIVED.separationGainPp\` و\`DERIVED.externalAurocMean\` مباشرة من ملف البيانات بدل كتابتها كنصوص منفصلة.
- **القيم المسندة بالبيانات (\`collectDataNumbers\`):** بقية الثوابت خارج مصفوفات الرسوم البيانية وتحويلات النسب المئوية المحصورة بحقول \`auroc\` و\`acc\` و\`fpr95\` و\`auprc\` و\`f1\` الصريحة، لمنع تحول جداول الضوضاء أو قيم p إلى نسب مئوية موهمة.

يتولى \`formatClaim(id, lang, variant)\` تنسيق كل ادعاء حسب اللغة: النقطة العشرية في الإنجليزية والإسبانية، والفاصلة العشرية مع مسافة قبل علامة النسبة في الألمانية والفرنسية عبر \`formatLocaleNumber\`، وعزل الاتجاه في العربية عبر محارف Unicode (\`LRI\` ومسافة غير منقسمة حول \`±\` ثم \`PDI\`) حتى لا ينقلب ترتيب الإشارات في العرض العربي. وهكذا يخرج السجل قيماً مثل **\u206699.03%\u00a0±\u00a00.07% AUROC\u2069 (متوسط 3 بذور)** على CIFAR-10 و**\u20660.8673\u00a0±\u00a00.0230 AUROC\u2069 (تحقق متقاطع خماسي)** على FTI_Zer0P مع إبقاء التشتت والسياق ملازمين للرقم.

### 2. ماسح شجرة TypeScript AST وبوابة التصدير

لأن التصدير الساكن لـ Next.js يولد صفحات HTML بالإنجليزية بينما تسكن اللغات الأربع الأخرى في خرائط TypeScript وحزم المتصفح، ينفذ \`tools/claims/run-check.mjs\` مرحلتي فحص متكاملتين:

\`\`\`text
فحص المصدر (بدون بناء)
  ├─ شجرة AST لـ TS/TSX (scan-sources.mjs) -> وحدات لكل لغة (en/de/fr/es/ar)
  ├─ ملفات النصوص -> public/llms.txt وpublic/llms-full.txt وREADME.md
  ├─ رسوم SVG -> .github/readme/hero-dark.svg وhero-light.svg
  └─ تعريفات بطاقات OG + قفل SHA-256 (og-cards.lock.json)

فحص التصدير (verify-export.mjs بعد البناء)
  ├─ out/**/*.html -> عناصر الكتلة ووسوم meta وفحص الأرقام المتقاعدة
  ├─ out/_next/static/**/*.js -> فحص الأرقام المتقاعدة (مع تحييد عناوين الأخبار)
  └─ out/genie/prompt.json -> فقرات القواعد + كل مدخلات المعرفة
\`\`\`

يزيل \`src/lib/claims/read-figures.ts\` الوسوم المضمنة (\`<span>\` و\`<tspan>\` و\`<bdi>\`) ومحارف الاتجاه والمسافات الخاصة، ويوحّد \`+/-\` إلى \`±\`، ويميز فواصل الآلاف (\`9,000\` في الإنجليزية والعربية مقابل \`9.000\` في الألمانية والفرنسية والإسبانية) عن الفواصل العشرية. ويُعدّ أي رقم عشري مجاور لوحدة (\`%\` أو \`pp\`) أو كلمة مقياس (\`AUROC\` أو \`FPR\` أو \`دقة\` وما يقابلها) ادعاءً ما لم يُستثنَ بسبب موثق في \`tools/claims/non-results.json\` (بحد أقصى 25 بنداً).

### 3. القيم المتقاعدة وحدود ESLint وأقفال صور OG

تُخزّن القيم المتقاعدة في \`src/lib/claims/retired.ts\` كمقاطع نصية موصولة وقت التشغيل كي لا تتعثر عمليات البحث النصي على الملف نفسه. وتمنع قواعد \`no-restricted-imports\` في \`eslint.config.mjs\` مجلدي \`src/components\` و\`src/app\` من استيراد \`claims/check\` أو \`claims/retired\` أو \`claims/read-figures\` كي لا يعيد المقلّص تجميعها داخل حزمة المتصفح.

أما صور OpenGraph المصدّرة بصيغة PNG فلا يمكن فحص نصوصها بالتعبيرات النمطية؛ لذا يحسب \`tools/claims/og-lock.mjs\` بصمة SHA-256 لكل من بيانات البطاقة \`[eyebrow, title, sub, stat]\` وبايتات ملف PNG الناتج داخل \`tools/claims/og-cards.lock.json\`. أي تعديل في \`tools/generate-og-images.mjs\` دون إعادة توليد الصور يفشل فوراً بقاعدة \`stale-og-image\`, بينما يبقى ملف \`tools/claims/baseline.json\` فارغاً (\`[]\`) بضمان \`tests/claims/sources.test.ts\`.

## Spec 007: بروكسي Cloudflare Worker بلا تسريب

ينقل Spec 007 مبدأ الفصل الحتمي نفسه إلى المساعد Genie: تبقى قواعد الموجه، واختيار النموذج، وسقوف الاستهلاك داخل العامل الطرفي، مع تحقق وقت البناء من خلو حزم المتصفح من جمل القواعد.

### 1. بروتوكول v2 بالمعرفات وبناء الموجه خادمياً

توقف \`src/lib/genie/providers.ts\` عن بناء أو إرسال موجه النظام. ترسل كل محادثة حمولة \`v2\` مقتضبة تضم \`version\` و\`turns\` (بحد أقصى 16 دوراً من \`user\` و\`assistant\`، وآخرها \`user\`) و\`lane\` (\`fast\` أو \`deep\`) و\`provider\` (\`zai\` أو \`groq\`) و\`lang\` و\`section\` و\`pathname\` وحتى 4 معرفات \`entryIds\` وخيار \`stream\`.

داخل \`worker/lib/handler.js\` تسير الفحوص بالترتيب قبل أي اتصال بالمزود:

1. **فحص الأصل والطريقة:** يسمح بنطاق الإنتاج فقط (وبـ localhost عند التفعيل) ويجيب على \`OPTIONS\` بالحالة \`204\`.
2. **تحديد معدل العميل:** يحوّل \`clientKey\` عنوان IPv4 كما هو ويختزل IPv6 إلى بادئة \`/64\` (مع توحيد عناوين IPv4 المضمّنة)، ليفرض حد 8 طلبات في الدقيقة لكل نقطة حضور، ويفشل مغلقاً (\`503\`) عند غياب الربط.
3. **التحقق من الحجم والبنية:** يحد الجسم بـ 64000 بايت، ودور \`user\` بـ 2000 محرف، ودور \`assistant\` بـ 8000 محرف. ويرفض \`request.js\` أي رسالة \`system\` في \`v2\` بينما يصحح القيم المجهولة في \`lang\` أو \`section\` أو \`pathname\` أو \`entryIds\` بالعودة للافتراضات المنشورة.
4. **تأليف الموجه:** يجلب \`prompt-source.js\` ملف \`/genie/prompt.json\` (المولّد ساكنًا عبر \`src/app/genie/prompt.json/route.ts\`) بمهلة 2000 مللي ثانية وذاكرة مؤقتة لمدة 10 دقائق تتحدث في الخلفية عبر \`ctx.waitUntil\`، مع الرجوع إلى الملف المولّد \`worker/prompt-bundle.js\` عند أي عطل. ويملأ \`composePrompt\` القوالب بدالة استبدال تمنع توسعة أي نص يشبه \`{{slot}}\` ثم يقصّ الناتج عند 7500 محرف.

### 2. حدود ESLint وفحص تسرب الحزم

لمنع تسرب قواعد الموجه نحو الواجهة، يفرض \`eslint.config.mjs\` مسار استيراد من خطوتين: لا يستورد \`prompt-rules.ts\` إلا \`prompt-file.ts\`، ولا يستورد \`prompt-file.ts\` إلا مسار \`prompt.json\`. وبعد \`npm run build\` يستخرج \`tools/verify-export.mjs\` كل جملة قاعدة بطول لا يقل عن 40 محرفاً من \`out/genie/prompt.json\` ويمسح كل ملفات \`out/_next/static/**/*.js\` عبر \`tools/genie-rules-leak.mjs\` بصيغها النصية وهروب JSON وترميز \`\\uXXXX\`.

### 3. ميزانيات Durable Objects وتصفية البث والقياس الخالي من المحتوى

يثبّت \`worker/lib/settings.js\` قائمة \`MODEL_ALLOWLIST\` وحدود الرموز (900 لـ \`fast\` و1600 لـ \`deep\`) والحرارة وجهد الاستدلال في الخادم متجاهلاً أي حقول مرسلة من العميل. وقبل استدعاء المزود يتحقق \`handler.js\` من مفتاح الإيقاف السري \`GENIE_STOP\` (الباقي عبر النشرات) ومفتاح المزود، ثم يستدعي \`checkBudget\` على كائن \`GenieBudget\` Durable Object المدعوم بـ SQLite لكل مزود لتتبع نوافذ UTC الثابتة لـ 5 ساعات واليوم (\`zai\`: 100 / 300؛ \`groq\`: 200 / 600). وبفضل التنفيذ التسلسلي في Durable Objects يتم الفحص والعدّ ذرياً مع فشل مغلق (\`503\`) عند مهلة 2000 مللي ثانية.

ويضبط \`worker/lib/upstream.js\` مهلتين من لحظة وصول الطلب (18000 مللي ثانية لأول بايت و58000 مللي ثانية للإجمالي، داخل حدود المتصفح البالغة 20 و60 ثانية)، ويمرر بث SSE عبر \`errorEventTransform\` الذي يفك فقط الأسطر الحاوية على \`"error"\` أو \`\\u\` لاستبدال أخطاء المزود بأكواد موحدة (\`upstream_error\` و\`upstream_timeout\` و\`budget_exhausted\` و\`rate_limited\` و\`unavailable\`) دون كشف أسرار أو أسماء نماذج. وأخيراً يكتب \`telemetry.js\` نقطة واحدة في Workers Analytics Engine لكل طلب مجاز بالأعداد والأزمنة فقط دون أي نصوص محادثة أو عناوين IP أو وكلاء مستخدم.

## المقايضات والقيود الصريحة

- **تصدير HTML أحادي اللغة:** لأن التصدير الساكن في Next.js ينتج HTML إنجليزياً فقط، يعتمد التحقق من الألمانية والفرنسية والإسبانية والعربية على ماسح AST في TypeScript بدل خمس نسخ HTML؛ وتعتمد بطاقات JSX التي تفصل الرقم عن التسمية على مسح HTML الإنجليزي أو التحويل إلى \`formatClaim\`.
- **استخلاص حتمي لا دلالي:** يفحص \`read-figures.ts\` الكسور العشرية المجاورة للوحدات ومصطلحات القياس، لذا لا يلتقط الصياغات الحرة خارج \`QUALIFIERS\`، كما تتطلب الكسور البريئة قرب كلمات القياس استثناءً مبرراً في \`non-results.json\`.
- **تحديد معدل محلي مقابل زمن DO العالمي:** يعمل ربط \`ratelimits\` تقريبياً لكل نقطة حضور في Cloudflare، بينما يتطلب ضبط الميزانية العالمية رحلة ذهاب وإياب إلى Durable Object في كل طلب مع اعتمادية تفشل مغلقة.
- **سلامة القواعد لا سريتها:** نشر \`/genie/prompt.json\` يجعل قواعد Genie متاحة للمراجعة قصداً؛ إبعادها عن \`_next/static\` يمنع الانجراف ويغلق التمرير الاعتباطي للموجهات، بينما تبقى أدوار \`user\` و\`assistant\` السابقة مدخلات غير موثوقة مقيدة بالحدود والطول.
- **نشر العامل يدوياً:** يتحقق التكامل المستمر من تطابق \`worker/prompt-bundle.js\` (\`tests/genie/worker-prompt.test.ts\`) ويشغّل \`worker/chat-proxy.selftest.mjs\` محلياً بمحاكيات، لكن النشر عبر Wrangler يظل يدوياً؛ وبين النشرات يعتمد العامل على تخزين \`prompt.json\` المؤقت لعشر دقائق أو نسخته المضمنة السابقة.
        `,
      },
    },
  },
  {
    slug: 'deterministic-guardrails-for-llm-and-agent-systems',
    date: '2026-11-25',
    ogImage: '/og-deterministic-guardrails.png',
    lastModified: '2026-11-25',
    translations: {
      en: {
        title: "Deterministic Guardrails for LLM and Agent Systems: Sihem's Arbiter and mergeproof",
        excerpt:
          "Why probabilistic language models need deterministic boundaries around scheduling, state, and verification—illustrated through Sihem's generators-arbiter-composer pipeline and mergeproof's zero-LLM pull-request gate.",
        tags: ['Agentic AI', 'LLM Systems', 'Deterministic Guardrails', 'Sihem', 'mergeproof', 'Supabase'],
        readingTime: '9 min read',
        faq: [
          {
            question: 'How does Sihem separate deterministic decisions from LLM generation?',
            answer:
              'Sihem splits execution into generators, a deterministic arbiter, and a composer. Deterministic scheduling and trigger rules evaluate calendar shifts and routines before an LLM composes the Telegram or PWA check-in.',
          },
          {
            question: 'What stage is Sihem currently in?',
            answer:
              'Sihem is in invitation-only beta on Telegram (@sihem_ai_bot) and an installable PWA (sihem-pwa.pages.dev) within the tech2b incubator in Linz, alongside a native Android client (Kotlin/Jetpack Compose) in private testing.',
          },
          {
            question: 'What does mergeproof check, and what are its limits?',
            answer:
              'mergeproof (@ahmed-3m/mergeproof, zero dependencies, MIT) checks AI-written pull requests against configured deterministic merge requirements—such as flagging modified existing tests for human review—with 0 LLM calls. Passing deterministic checks does not guarantee defect-free code.',
          },
        ],
        content: `
## The Reliability Gap in LLM and Agent Workflows

Probabilistic models excel at messy interfaces: summarizing a shifting schedule, adapting tone to a tired user, or drafting a pull request across unfamiliar files. What they are poor at is enforcing hard invariants consistently over time.

When an assistant decides **whether** to interrupt someone, or an automated reviewer decides **whether** an AI-written patch touches protected tests, letting a language model improvise the rule turns a deterministic policy question into a coin flip.

Across two separate projects—[Sihem](https://ahmed-3m.github.io/case-studies/sihem/) (a proactive habits and planning assistant) and [mergeproof](https://github.com/ahmed-3m/mergeproof) (a zero-dependency pull-request gate)—I reached the same architectural rule: keep the probabilistic model inside the synthesis layer, and wrap state, scheduling, and policy checks in deterministic code.

## Pattern 1: Sihem's Generators → Arbiter → Composer Split

Sihem is an independent personal-mentor project accepted into the **tech2b** incubator in Linz. It is currently running in **invitation-only beta** via a Telegram bot ([t.me/sihem_ai_bot](https://t.me/sihem_ai_bot)) and an installable progressive web app ([sihem-pwa.pages.dev](https://sihem-pwa.pages.dev/)), alongside a native Android client built in Kotlin and Jetpack Compose in private testing.

Early prototypes showed why putting scheduling logic inside a single LLM prompt breaks down: a model cannot reliably track quiet hours, avoid duplicate nudges, or weigh calendar shifts across days from prompt instructions alone.

Instead, Sihem separates proactive outreach into three explicit stages:

\`\`\`text
Signals (calendar, routines, activity logs)
   -> Generators (candidate check-ins)
   -> Deterministic Arbiter (rules, cooldowns, schedule state)
   -> Composer (pgvector RAG + multi-provider LLM)
\`\`\`

### 1. Generators

Scheduled jobs driven by ` + '`pg_cron`' + ` inside Supabase inspect recent activity logs (workouts, medication, study sessions, custom habits, and Google Calendar sync) and propose candidate outreach moments—such as a morning briefing, an evening review, or a check-in after a shifted calendar event.

### 2. Deterministic Arbiter

The arbiter runs as plain TypeScript logic inside **Deno / Supabase Edge Functions** backed by **Supabase PostgreSQL with Row-Level Security (RLS)**. It applies deterministic scheduling and trigger rules before any text is generated:

- Check whether a candidate trigger conflicts with quiet windows, recent check-ins, or already-completed items.
- Enforce per-user isolation through PostgreSQL RLS policies before any context is assembled.
- Suppress redundant notifications so the assistant stays non-spammy even when schedules move repeatedly.

Only candidates that pass the arbiter reach the language model.

### 3. Composer and Multi-Provider Failover

Once the arbiter approves a trigger, the composer retrieves long-term user context from ` + '`pgvector`' + ` RAG memory and drafts the message. Because an outage from a single LLM API breaks daily habit continuity, Sihem routes calls across multiple providers (**GLM**, **Gemini**, and **Groq**) with escalation and automatic failover, optionally generating voice notes via **Cloudflare MeloTTS**.

Even with deterministic scheduling, generated text still requires validation and can contain errors. And because Sihem is in invitation-only beta, I treat cohort testing in Linz as ongoing product validation rather than claiming measured user outcome gains.

## Pattern 2: mergeproof — 0 LLM Calls at Merge Time

The same boundary problem shows up when coding agents open pull requests. Asking an LLM reviewer to verify whether an AI-generated diff obeyed repo rules introduces latency, cost, and non-determinism into a check that should be purely mechanical.

[mergeproof](https://github.com/ahmed-3m/mergeproof) (published on npm as ` + '`@ahmed-3m/mergeproof`' + `, zero dependencies, MIT license) takes the opposite approach:

- **0 LLM calls:** every check runs deterministically against the diff and configured merge requirements.
- **Flagging risky edits:** for example, if an AI-written pull request modifies an existing test file, ` + '`mergeproof`' + ` flags the PR for human review rather than letting a green test suite mask a weakened assertion.
- **Explicit honesty about scope:** passing deterministic merge requirements does **not** guarantee defect-free code; it simply enforces repeatable baseline hygiene before a human spends review time.

## Shared Design Principle

1. **Let deterministic code own policy and timing:** trigger rules, RLS permissions, cooldowns, and diff-level merge gates belong in testable code, not prompts.
2. **Let probabilistic models own synthesis:** natural phrasing, multimodal meal-photo interpretation, and semantic retrieval over ` + '`pgvector`' + ` embeddings are where LLMs add real flexibility.
3. **Design for provider failure:** multi-provider routing with failover keeps user-facing assistants resilient without relaxing the upstream arbiter rules.

Whether the domain is out-of-distribution vision detection or agentic software workflows, reliability comes from knowing where the model's authority stops.
        `,
      },
      de: {
        title: 'Deterministische Guardrails für LLM- und Agentensysteme: Sihems Arbiter und mergeproof',
        excerpt:
          'Warum probabilistische Sprachmodelle deterministische Grenzen bei Zeitplanung, Zustand und Verifikation brauchen – gezeigt an Sihems Generators-Arbiter-Composer-Pipeline und dem LLM-freien PR-Gate mergeproof.',
        tags: ['Agentic AI', 'LLM-Systeme', 'Deterministische Guardrails', 'Sihem', 'mergeproof', 'Supabase'],
        readingTime: '9 Min. Lesezeit',
        faq: [
          {
            question: 'Wie trennt Sihem deterministische Entscheidungen von der LLM-Generierung?',
            answer:
              'Sihem teilt die Ausführung in Generatoren, einen deterministischen Arbiter und einen Komponisten. Deterministische Planungs- und Trigger-Regeln prüfen Kalenderänderungen und Routinen, bevor ein LLM die Telegram- oder PWA-Nachricht formuliert.',
          },
          {
            question: 'In welcher Phase befindet sich Sihem aktuell?',
            answer:
              'Sihem läuft als Beta mit Einladung auf Telegram (@sihem_ai_bot) und als installierbare PWA (sihem-pwa.pages.dev) im tech2b-Inkubator in Linz; ein nativer Android-Client (Kotlin/Jetpack Compose) befindet sich im privaten Test.',
          },
          {
            question: 'Was prüft mergeproof, und wo liegen die Grenzen?',
            answer:
              'mergeproof (@ahmed-3m/mergeproof, ohne Abhängigkeiten, MIT) prüft KI-generierte Pull Requests gegen konfigurierte deterministische Merge-Anforderungen – etwa das Markieren geänderter bestehender Tests zur menschlichen Prüfung – mit 0 LLM-Aufrufen. Bestandene Prüfungen garantieren keinen fehlerfreien Code.',
          },
        ],
        content: `
## Die Zuverlässigkeitslücke in LLM- und Agenten-Workflows

Probabilistische Modelle sind stark an unstrukturierten Schnittstellen: einen verschobenen Tagesplan zusammenfassen, den Ton anpassen oder einen Pull Request über unbekannte Dateien entwerfen. Schwach sind sie darin, harte Invarianten dauerhaft und reproduzierbar durchzusetzen.

Wenn ein Assistent entscheidet, **ob** er jemanden unterbrechen darf, oder ein automatisierter Review-Schritt prüft, **ob** ein KI-Patch bestehende Tests verändert hat, macht ein Sprachmodell aus einer klaren Regel schnell einen Zufallstreffer.

In zwei Projekten – [Sihem](https://ahmed-3m.github.io/case-studies/sihem/) (ein proaktiver Gewohnheits- und Planungsassistent) und [mergeproof](https://github.com/ahmed-3m/mergeproof) (ein Pull-Request-Gate ohne Abhängigkeiten) – hat sich dasselbe Prinzip bewährt: Das probabilistische Modell bleibt in der Syntheseschicht, während Zustand, Zeitplanung und Policy-Prüfungen in deterministischem Code liegen.

## Muster 1: Sihems Trennung in Generatoren → Arbiter → Komponist

Sihem ist ein eigenständiges Nebenprojekt im **tech2b**-Inkubator in Linz. Es läuft aktuell als **Beta mit Einladung** über einen Telegram-Bot ([t.me/sihem_ai_bot](https://t.me/sihem_ai_bot)) und eine installierbare Web-App ([sihem-pwa.pages.dev](https://sihem-pwa.pages.dev/)); zusätzlich befindet sich ein nativer Android-Client in Kotlin und Jetpack Compose im privaten Test.

Frühe Prototypen zeigten, warum Zeitplanlogik nicht in einen einzigen LLM-Prompt gehört: Ein Sprachmodell hält Ruhezeiten, Abkühlphasen gegen Spam oder verschobene Kalendereinträge über mehrere Tage nicht zuverlässig allein über Prompt-Anweisungen ein.

Darum trennt Sihem proaktive Check-ins in drei klar abgegrenzte Stufen:

\`\`\`text
Signale (Kalender, Routinen, Aktivitätslogs)
   -> Generatoren (Kandidaten für Check-ins)
   -> Deterministischer Arbiter (Regeln, Cooldowns, Zeitplan-Zustand)
   -> Komponist (pgvector RAG + Multi-Provider-LLM)
\`\`\`

### 1. Generatoren

Geplante Jobs über ` + '`pg_cron`' + ` in Supabase werten aktuelle Aktivitätsdaten (Workouts, Medikation, Lerneinheiten, individuelle Gewohnheiten und Google-Kalender-Sync) aus und schlagen mögliche Zeitpunkte vor – etwa ein Morgenbriefing, ein Abendreview oder eine Nachfrage nach einem verschobenen Termin.

### 2. Deterministischer Arbiter

Der Arbiter läuft als regulärer TypeScript-Code in **Deno / Supabase Edge Functions** auf Basis von **Supabase PostgreSQL mit Row-Level Security (RLS)**. Er wendet deterministische Planungs- und Trigger-Regeln an, bevor überhaupt Text erzeugt wird:

- Prüfung, ob ein Kandidat mit Ruhezeiten, kürzlichen Check-ins oder bereits erledigten Punkten kollidiert.
- Strikte Datentrennung pro Nutzer durch PostgreSQL-RLS-Regeln vor dem Zusammenstellen des Kontexts.
- Unterdrückung doppelter Impulse, damit der Assistent auch bei häufigen Terminänderungen nicht aufdringlich wird.

Nur freigegebene Kandidaten erreichen das Sprachmodell.

### 3. Komponist und Multi-Provider-Failover

Sobald der Arbiter einen Impuls freigibt, lädt der Komponist langfristigen Kontext aus dem ` + '`pgvector`' + `-RAG-Speicher und formuliert die Nachricht. Da der Ausfall einer einzelnen LLM-API die Kontinuität sofort unterbricht, routet Sihem Anfragen über mehrere Anbieter (**GLM**, **Gemini** und **Groq**) mit Eskalation und automatischem Failover sowie optionaler Sprachausgabe über **Cloudflare MeloTTS**.

Auch mit deterministischer Zeitplanung muss generierter Text validiert werden und kann Fehler enthalten. Da sich Sihem in einer Beta mit Einladung befindet, dienen die Tests in Linz der laufenden Produktvalidierung – ohne vorab gemessene Wirkungskennzahlen zu behaupten.

## Muster 2: mergeproof – 0 LLM-Aufrufe beim Merge

Dasselbe Abgrenzungsproblem entsteht, wenn Coding-Agenten Pull Requests öffnen. Ein LLM zu fragen, ob ein KI-Diff die Repo-Regeln einhält, bringt Latenz, Kosten und Nicht-Determinismus in eine Prüfung, die rein mechanisch sein sollte.

[mergeproof](https://github.com/ahmed-3m/mergeproof) (auf npm als ` + '`@ahmed-3m/mergeproof`' + `, ohne Abhängigkeiten, MIT-Lizenz) geht den umgekehrten Weg:

- **0 LLM-Aufrufe:** Jede Prüfung läuft deterministisch gegen den Diff und die konfigurierten Merge-Anforderungen.
- **Riskante Änderungen markieren:** Ändert ein KI-Pull-Request beispielsweise eine bestehende Testdatei, markiert ` + '`mergeproof`' + ` den PR zur menschlichen Prüfung, statt eine abgeschwächte Assertion hinter grünen Tests zu verbergen.
- **Klare Grenzen:** Bestandene deterministische Prüfungen garantieren **keinen** fehlerfreien Code – sie sichern lediglich wiederholbare Basis-Hygiene vor dem menschlichen Review.

## Gemeinsames Architekturprinzip

1. **Deterministischer Code besitzt Regeln und Timing:** Trigger-Logik, RLS-Berechtigungen, Cooldowns und Diff-Gates gehören in testbaren Code, nicht in Prompts.
2. **Probabilistische Modelle besitzen die Synthese:** Natürliche Formulierungen, multimodale Mahlzeitenfoto-Auswertung und semantische Suche über ` + '`pgvector`' + ` sind die Stärken von LLMs.
3. **Ausfälle einplanen:** Multi-Provider-Routing mit Failover hält Assistenten verfügbar, ohne die vorgelagerten Arbiter-Regeln aufzuweichen.

Ob bei Out-of-Distribution-Erkennung in der Bildverarbeitung oder bei agentischen Workflows: Verlässlichkeit entsteht dort, wo die Zuständigkeit des Modells sauber begrenzt ist.
        `,
      },
      fr: {
        title: "Garde-fous déterministes pour systèmes LLM et agents : l'arbitre de Sihem et mergeproof",
        excerpt:
          "Pourquoi les modèles de langage probabilistes ont besoin de frontières déterministes pour la planification, l'état et la vérification — illustré par l'architecture générateurs-arbitre-compositeur de Sihem et le contrôle de PR sans LLM mergeproof.",
        tags: ['IA agentique', 'Systèmes LLM', 'Garde-fous déterministes', 'Sihem', 'mergeproof', 'Supabase'],
        readingTime: '9 min de lecture',
        faq: [
          {
            question: 'Comment Sihem sépare-t-il les décisions déterministes de la génération LLM ?',
            answer:
              "Sihem sépare l'exécution en générateurs, un arbitre déterministe et un compositeur. Des règles déterministes évaluent les changements d'agenda et les habitudes avant qu'un LLM ne rédige le message Telegram ou PWA.",
          },
          {
            question: 'À quel stade se trouve Sihem actuellement ?',
            answer:
              "Sihem est en bêta sur invitation sur Telegram (@sihem_ai_bot) et en PWA installable (sihem-pwa.pages.dev) au sein de l'incubateur tech2b à Linz, avec un client Android natif (Kotlin/Jetpack Compose) en test privé.",
          },
          {
            question: 'Que vérifie mergeproof et quelles sont ses limites ?',
            answer:
              "mergeproof (@ahmed-3m/mergeproof, zéro dépendance, licence MIT) vérifie les pull requests écrites par IA selon des critères de fusion déterministes — par exemple signaler les tests existants modifiés pour revue humaine — avec 0 appel LLM. Réussir ces vérifications ne garantit pas un code sans défaut.",
          },
        ],
        content: `
## Le déficit de fiabilité dans les workflows LLM et agents

Les modèles probabilistes excellent aux interfaces ambiguës : résumer un emploi du temps mouvant, adapter le ton ou rédiger une pull request dans un dépôt peu familier. En revanche, ils appliquent mal des invariants stricts dans la durée.

Lorsqu'un assistant décide **s'il doit** interrompre quelqu'un, ou qu'un contrôle automatique vérifie **si** un correctif généré par IA modifie des tests existants, confier la règle à un modèle de langage transforme une politique déterministe en tirage aléatoire.

Sur deux projets distincts — [Sihem](https://ahmed-3m.github.io/case-studies/sihem/) (assistant proactif d'habitudes et de planification) et [mergeproof](https://github.com/ahmed-3m/mergeproof) (porte de contrôle de PR sans dépendance) — j'ai appliqué la même séparation : laisser le modèle probabiliste dans la couche de synthèse, et confier l'état, la planification et la conformité à du code déterministe.

## Modèle 1 : la séparation Générateurs → Arbitre → Compositeur de Sihem

Sihem est un projet personnel accepté dans l'incubateur **tech2b** à Linz. Il fonctionne actuellement en **bêta sur invitation** via un bot Telegram ([t.me/sihem_ai_bot](https://t.me/sihem_ai_bot)) et une application web progressive installable ([sihem-pwa.pages.dev](https://sihem-pwa.pages.dev/)), avec un client Android natif en Kotlin et Jetpack Compose en test privé.

Les premiers prototypes ont montré pourquoi la logique de planification ne doit pas vivre dans un prompt unique : un LLM ne garantit pas de manière fiable les plages de calme, la déduplication des rappels ni la gestion des décalages d'agenda sur plusieurs jours.

Sihem découpe donc les relances proactives en trois étapes explicites :

\`\`\`text
Signaux (agenda, routines, journaux d'activité)
   -> Générateurs (candidats de suivi)
   -> Arbitre déterministe (règles, délais, état du planning)
   -> Compositeur (RAG pgvector + LLM multi-fournisseurs)
\`\`\`

### 1. Générateurs

Des tâches planifiées par ` + '`pg_cron`' + ` dans Supabase examinent les journaux récents (entraînements, médication, sessions d'étude, habitudes personnalisées et synchro Google Calendar) et proposent des moments candidats : briefing du matin, bilan du soir ou suivi après le déplacement d'un événement.

### 2. Arbitre déterministe

L'arbitre s'exécute en TypeScript pur dans des **Edge Functions Deno / Supabase** appuyées sur **Supabase PostgreSQL avec Row-Level Security (RLS)**. Il applique des règles déterministes de planification et de déclenchement avant toute génération de texte :

- Vérifier qu'un déclencheur candidat n'entre pas en conflit avec les heures calmes, des rappels récents ou des tâches déjà accomplies.
- Isoler strictement les données par utilisateur via les politiques RLS de PostgreSQL avant d'assembler le contexte.
- Éviter les notifications redondantes même lorsque l'agenda change plusieurs fois de suite.

Seuls les candidats validés par l'arbitre atteignent le modèle de langage.

### 3. Compositeur et basculement multi-fournisseurs

Une fois le déclenchement approuvé, le compositeur récupère le contexte long terme dans la mémoire RAG ` + '`pgvector`' + ` et rédige le message. Comme la panne d'une seule API LLM brise immédiatement la régularité des habitudes, Sihem route les appels entre plusieurs fournisseurs (**GLM**, **Gemini** et **Groq**) avec escalade et basculement automatique, plus des mémos vocaux via **Cloudflare MeloTTS**.

Même avec une planification déterministe, le texte généré doit être validé et peut contenir des erreurs. Et comme Sihem reste en bêta sur invitation, les tests menés à Linz servent à la validation produit en cours, sans revendiquer de gains chiffrés d'impact utilisateur.

## Modèle 2 : mergeproof — 0 appel LLM au moment de la fusion

Le même problème de frontière apparaît lorsque des agents de code ouvrent des pull requests. Demander à un relecteur LLM si un diff généré par IA respecte les règles du dépôt ajoute latence, coût et variabilité à un contrôle qui doit rester purement mécanique.

[mergeproof](https://github.com/ahmed-3m/mergeproof) (publié sur npm sous ` + '`@ahmed-3m/mergeproof`' + `, zéro dépendance, licence MIT) adopte l'approche inverse :

- **0 appel LLM :** chaque vérification s'exécute de manière déterministe sur le diff et les exigences de fusion configurées.
- **Signalement des modifications sensibles :** par exemple, si une pull request écrite par IA modifie un fichier de test existant, ` + '`mergeproof`' + ` signale la PR pour une revue humaine au lieu de laisser des tests verts masquer une assertion affaiblie.
- **Portée explicite :** réussir les vérifications déterministes ne garantit **pas** un code sans défaut ; cela impose simplement une hygiène répétable avant la revue humaine.

## Principe de conception partagé

1. **Laisser au code déterministe les règles et le timing :** déclencheurs, permissions RLS, délais d'attente et portes de fusion sur diff appartiennent au code testable, pas aux prompts.
2. **Laisser aux modèles probabilistes la synthèse :** formulation naturelle, analyse multimodale de photos de repas et recherche sémantique sur ` + '`pgvector`' + ` exploitent au mieux la souplesse des LLM.
3. **Prévoir la panne des fournisseurs :** le routage multi-fournisseurs avec basculement préserve la disponibilité sans affaiblir les règles de l'arbitre en amont.

De la détection OOD en vision par ordinateur aux workflows d'agents logiciels, la fiabilité vient d'une limite nette autour de l'autorité du modèle.
        `,
      },
      es: {
        title: 'Controles deterministas para sistemas LLM y agentes: el árbitro de Sihem y mergeproof',
        excerpt:
          'Por qué los modelos de lenguaje probabilísticos necesitan límites deterministas en planificación, estado y verificación, ilustrado con la arquitectura generadores-árbitro-compositor de Sihem y la puerta de PR sin LLM mergeproof.',
        tags: ['IA agéntica', 'Sistemas LLM', 'Controles deterministas', 'Sihem', 'mergeproof', 'Supabase'],
        readingTime: '9 min de lectura',
        faq: [
          {
            question: '¿Cómo separa Sihem las decisiones deterministas de la generación con LLM?',
            answer:
              'Sihem divide la ejecución en generadores, un árbitro determinista y un compositor. Reglas deterministas evalúan los cambios de calendario y las rutinas antes de que un LLM redacte el aviso por Telegram o PWA.',
          },
          {
            question: '¿En qué fase se encuentra Sihem actualmente?',
            answer:
              'Sihem está en beta por invitación en Telegram (@sihem_ai_bot) y como PWA instalable (sihem-pwa.pages.dev) dentro de la incubadora tech2b en Linz, junto con un cliente nativo de Android (Kotlin/Jetpack Compose) en pruebas privadas.',
          },
          {
            question: '¿Qué comprueba mergeproof y cuáles son sus límites?',
            answer:
              'mergeproof (@ahmed-3m/mergeproof, cero dependencias, licencia MIT) valida pull requests escritos por IA frente a requisitos de fusión deterministas configurados —por ejemplo, marcar pruebas existentes modificadas para revisión humana— con 0 llamadas LLM. Superar estas comprobaciones no garantiza código sin errores.',
          },
        ],
        content: `
## La brecha de fiabilidad en flujos con LLM y agentes

Los modelos probabilísticos brillan en interfaces ambiguas: resumir un horario cambiante, adaptar el tono o redactar un pull request en archivos poco conocidos. Donde fallan es en hacer cumplir invariantes estrictas de forma constante a lo largo del tiempo.

Cuando un asistente decide **si debe** interrumpir a una persona, o una revisión automática comprueba **si** un parche escrito por IA ha tocado pruebas existentes, dejar la regla en manos de un modelo de lenguaje convierte una política determinista en una moneda al aire.

En dos proyectos distintos —[Sihem](https://ahmed-3m.github.io/case-studies/sihem/) (un asistente proactivo de hábitos y planificación) y [mergeproof](https://github.com/ahmed-3m/mergeproof) (una puerta de pull requests sin dependencias)— apliqué el mismo principio: mantener el modelo probabilístico en la capa de síntesis y encerrar el estado, la programación horaria y las políticas en código determinista.

## Patrón 1: separación Generadores → Árbitro → Compositor en Sihem

Sihem es un proyecto independiente aceptado en la incubadora **tech2b** en Linz. Actualmente opera en **beta por invitación** mediante un bot de Telegram ([t.me/sihem_ai_bot](https://t.me/sihem_ai_bot)) y una aplicación web instalable ([sihem-pwa.pages.dev](https://sihem-pwa.pages.dev/)), junto con un cliente nativo de Android en Kotlin y Jetpack Compose en pruebas privadas.

Los primeros prototipos mostraron por qué la lógica de horarios no debe vivir dentro de un único prompt: un LLM no respeta de forma fiable las horas de descanso, los enfriamientos anti-spam ni los cambios repetidos de calendario solo a partir de instrucciones en texto.

Por eso Sihem divide los seguimientos proactivos en tres etapas explícitas:

\`\`\`text
Señales (calendario, rutinas, registros de actividad)
   -> Generadores (candidatos de seguimiento)
   -> Árbitro determinista (reglas, esperas, estado del horario)
   -> Compositor (RAG pgvector + LLM multiproveedor)
\`\`\`

### 1. Generadores

Tareas programadas mediante ` + '`pg_cron`' + ` en Supabase inspeccionan los registros recientes (entrenamientos, medicación, sesiones de estudio, hábitos personalizados y sincronización con Google Calendar) y proponen momentos candidatos, como un resumen matutino, una revisión nocturna o un seguimiento tras mover un evento.

### 2. Árbitro determinista

El árbitro se ejecuta como lógica TypeScript directa en **Deno / Supabase Edge Functions** sobre **Supabase PostgreSQL con Row-Level Security (RLS)**. Aplica reglas deterministas de programación y disparo antes de generar texto:

- Comprobar si un candidato choca con franjas de silencio, avisos recientes o tareas ya completadas.
- Aislar estrictamente los datos por usuario mediante políticas RLS de PostgreSQL antes de armar el contexto.
- Suprimir notificaciones redundantes incluso cuando la agenda cambia varias veces.

Solo los candidatos aprobados por el árbitro llegan al modelo de lenguaje.

### 3. Compositor y failover multiproveedor

Cuando el árbitro aprueba un disparo, el compositor recupera contexto a largo plazo desde la memoria RAG en ` + '`pgvector`' + ` y redacta el mensaje. Como la caída de una sola API LLM rompe de inmediato la constancia diaria, Sihem enruta las peticiones entre varios proveedores (**GLM**, **Gemini** y **Groq**) con escalado y failover automático, además de notas de voz opcionales con **Cloudflare MeloTTS**.

Incluso con programación determinista, el texto generado requiere validación y puede contener errores. Y al estar Sihem en beta por invitación, las pruebas en Linz se enfocan en la validación continua del producto sin afirmar mejoras medidas en resultados de usuarios.

## Patrón 2: mergeproof — 0 llamadas LLM al fusionar

El mismo problema de límites aparece cuando los agentes de código abren pull requests. Pedir a un revisor LLM que verifique si un diff generado por IA cumplió las reglas del repositorio añade latencia, coste y variabilidad a una comprobación que debería ser puramente mecánica.

[mergeproof](https://github.com/ahmed-3m/mergeproof) (publicado en npm como ` + '`@ahmed-3m/mergeproof`' + `, cero dependencias, licencia MIT) sigue el camino contrario:

- **0 llamadas LLM:** cada comprobación se ejecuta de forma determinista sobre el diff y los requisitos de fusión configurados.
- **Señalización de cambios sensibles:** por ejemplo, si un pull request escrito por IA modifica un archivo de prueba existente, ` + '`mergeproof`' + ` lo marca para revisión humana en lugar de dejar que una suite en verde oculte una aserción debilitada.
- **Alcance explícito:** superar los requisitos deterministas no garantiza un código libre de defectos; simplemente impone una higiene repetible antes de invertir tiempo de revisión humana.

## Principio de diseño compartido

1. **El código determinista manda sobre políticas y tiempos:** reglas de disparo, permisos RLS, esperas y puertas sobre diffs pertenecen a código comprobable, no a prompts.
2. **Los modelos probabilísticos mandan sobre la síntesis:** redacción natural, visión multimodal de fotos de comidas y recuperación semántica en ` + '`pgvector`' + ` aprovechan la flexibilidad de los LLM.
3. **Diseñar para caídas de proveedores:** el enrutamiento multiproveedor con failover mantiene disponible al asistente sin relajar las reglas previas del árbitro.

Tanto en visión por computador fuera de distribución como en flujos agénticos de software, la fiabilidad nace de saber dónde termina la autoridad del modelo.
        `,
      },
      ar: {
        title: 'الضوابط الحتمية لأنظمة LLM والوكلاء: محكّم Sihem وأداة mergeproof',
        excerpt:
          'لماذا تحتاج نماذج اللغة الاحتمالية إلى حدود حتمية حول الجدولة والحالة والتحقق — كما يتضح في بنية المولدات والمحكّم والمؤلف في Sihem وبوابة فحص طلبات الدمج mergeproof الخالية من LLM.',
        tags: ['الذكاء الوكيلي', 'أنظمة LLM', 'الضوابط الحتمية', 'Sihem', 'mergeproof', 'Supabase'],
        readingTime: '9 دقائق قراءة',
        faq: [
          {
            question: 'كيف يفصل Sihem القرارات الحتمية عن التوليد اللغوي؟',
            answer:
              'يقسّم Sihem التنفيذ إلى مولدات ثم محكّم حتمي ثم مؤلف. تقيّم قواعد الجدولة والتنبيه الحتمية تغيرات التقويم والروتين قبل أن يصيغ النموذج اللغوي رسالة المتابعة على تيليجرام أو PWA.',
          },
          {
            question: 'ما المرحلة الحالية لمشروع Sihem؟',
            answer:
              'يعمل Sihem في نسخة تجريبية بدعوة على تيليجرام (@sihem_ai_bot) وتطبيق ويب قابل للتثبيت (sihem-pwa.pages.dev) ضمن حاضنة tech2b في لينتس، إلى جانب تطبيق أندرويد أصلي (Kotlin/Jetpack Compose) قيد الاختبار الخاص.',
          },
          {
            question: 'ما الذي تفحصه أداة mergeproof وما حدودها؟',
            answer:
              'تفحص mergeproof (@ahmed-3m/mergeproof، بدون تبعيات، ترخيص MIT) طلبات الدمج المكتوبة بالذكاء الاصطناعي وفق متطلبات دمج حتمية محددة — مثل تنبيه المراجع البشري عند تعديل اختبارات قائمة — بـ 0 استدعاءات LLM. اجتياز هذه الفحوص لا يضمن خلو الشيفرة من الأخطاء.',
          },
        ],
        content: `
## فجوة الموثوقية في أنظمة النماذج اللغوية والوكلاء

تتفوق النماذج الاحتمالية عند التعامل مع الواجهات غير المهيكلة: تلخيص جدول متغيّر، أو تكييف الأسلوب، أو صياغة طلب دمج عبر ملفات متعددة. لكنها تضعف عندما يُطلب منها فرض قيود صارمة بثبات مع مرور الوقت.

عندما يقرر المساعد **متى** يقاطع المستخدم، أو تتحقق أداة مراجعة آلية **مما إذا** كان تعديل كتبه وكيل ذكاء اصطناعي قد مسّ اختبارات قائمة، فإن ترك القرار لنموذج لغوي يحوّل السياسة الصارمة إلى احتمال غير مضمون.

في مشروعين مختلفين — [Sihem](https://ahmed-3m.github.io/case-studies/sihem/) (مساعد استباقي للعادات والتخطيط) و[mergeproof](https://github.com/ahmed-3m/mergeproof) (بوابة فحص طلبات الدمج بدون تبعيات) — طبّقت المبدأ المعماري نفسه: إبقاء النموذج الاحتمالي في طبقة الصياغة والتوليد، ووضع الحالة والجدولة وقواعد التحقق داخل شيفرة حتمية.

## النمط الأول: فصل المولدات ← المحكّم ← المؤلف في Sihem

يُعدّ Sihem مشروعاً مستقلاً مقبولاً في حاضنة **tech2b** في لينتس. ويعمل حالياً في **نسخة تجريبية بدعوة** عبر بوت تيليجرام ([t.me/sihem_ai_bot](https://t.me/sihem_ai_bot)) وتطبيق ويب تقدمي قابل للتثبيت ([sihem-pwa.pages.dev](https://sihem-pwa.pages.dev/))، إلى جانب عميل أندرويد أصلي بلغة Kotlin وJetpack Compose في مرحلة الاختبار الخاص.

أوضحت النماذج الأولية المبكرة سبب فشل وضع منطق الجدولة داخل موجه نصي واحد للـ LLM: لا يستطيع النموذج التزام ساعات الهدوء أو منع التنبيهات المكررة أو تتبع تحولات التقويم عبر الأيام بدقة من التعليمات النصية وحدها.

لذلك يقسّم Sihem المتابعة الاستباقية إلى ثلاث مراحل واضحة:

\`\`\`text
Signals (calendar, routines, activity logs)
   -> Generators (candidate check-ins)
   -> Deterministic Arbiter (rules, cooldowns, schedule state)
   -> Composer (pgvector RAG + multi-provider LLM)
\`\`\`

### 1. المولدات

تفحص مهام مجدولة عبر ` + '`pg_cron`' + ` داخل Supabase سجلات النشاط الحديثة (التمارين، والأدوية، وجلسات الدراسة، والعادات المخصصة، ومزامنة Google Calendar) وتقترح نقاط متابعة مرشحة مثل الموجز الصباحي أو المراجعة المسائية أو المتابعة بعد تغيّر موعد في التقويم.

### 2. المحكّم الحتمي

يعمل المحكّم كشيفرة TypeScript حتمية داخل **Deno / Supabase Edge Functions** فوق **Supabase PostgreSQL مع أمان على مستوى الصفوف (RLS)**. ويطبّق قواعد الجدولة والتنبيه الحتمية قبل توليد أي نص:

- التحقق من تعارض التنبيه المرشح مع فترات الهدوء أو التنبيهات القريبة أو العناصر المكتملة.
- عزل بيانات كل مستخدم بصرامة عبر سياسات PostgreSQL RLS قبل تجميع السياق.
- منع الإشعارات المكررة حتى عند تغيّر المواعيد بشكل متكرر.

لا تصل إلى النموذج اللغوي إلا الحالات التي يجيزها المحكّم.

### 3. المؤلف والتبديل التلقائي بين المزودين

بعد موافقة المحكّم، يسترجع المؤلف السياق طويل المدى من ذاكرة ` + '`pgvector`' + ` RAG ويصوغ الرسالة. ولأن انقطاع واجهة LLM واحدة يكسر استمرارية العادات اليومية فوراً، يوجّه Sihem الطلبات عبر عدة مزودين (**GLM** و**Gemini** و**Groq**) مع تصعيد وتبديل تلقائي عند الأعطال، إضافةً إلى إمكانية توليد رسائل صوتية عبر **Cloudflare MeloTTS**.

وحتى مع الجدولة الحتمية، يظل النص المولّد بحاجة إلى تحقق وقد يحتوي على أخطاء. وبما أن Sihem لا يزال في نسخة تجريبية بدعوة، فإن الاختبارات الجارية في لينتس تهدف إلى التحقق من المنتج دون الادعاء بقياس تحسّن رقمي في نتائج المستخدمين.

## النمط الثاني: أداة mergeproof — صفر استدعاءات LLM عند الدمج

تظهر مشكلة الحدود نفسها عندما يفتح وكلاء البرمجة طلبات دمج. طلب التحقق من التزام التعديلات بقواعد المستودع من مراجع LLM يضيف زمناً وتكلفةً وتذبذباً إلى فحص ينبغي أن يكون ميكانيكياً بالكامل.

تعتمد أداة [mergeproof](https://github.com/ahmed-3m/mergeproof) (المنشورة على npm باسم ` + '`@ahmed-3m/mergeproof`' + `، بدون تبعيات وبترخيص MIT) النهج المعاكس:

- **0 استدعاءات LLM:** كل فحص يعمل بشكل حتمي على الفروقات البرمجية ومتطلبات الدمج المحددة.
- **تنبيه التعديلات الحساسة:** إذا عدّل طلب دمج مكتوب بالذكاء الاصطناعي ملف اختبار قائماً، تشير ` + '`mergeproof`' + ` إليه للمراجعة البشرية بدلاً من السماح لنجاح الاختبارات بإخفاء إضعاف الشروط.
- **وضوح الحدود:** اجتياز الفحوصات الحتمية لا يضمن خلو الشيفرة من الأخطاء؛ بل يفرض فقط حداً أدنى متكرراً للانضباط قبل وقت المراجعة البشرية.

## مبدأ التصميم المشترك

1. **الشيفرة الحتمية تملك القواعد والتوقيت:** قواعد الإطلاق وصلاحيات RLS وفترات التهدئة وبوابات الدمج مكانها الشيفرة القابلة للاختبار، لا الموجهات النصية.
2. **النماذج الاحتمالية تملك الصياغة:** الصياغة الطبيعية، وفهم صور الوجبات متعدد الوسائط، والاسترجاع الدلالي عبر ` + '`pgvector`' + ` هي مواضع قوة نماذج اللغة.
3. **التصميم لتجاوز الأعطال:** التوجيه متعدد المزودين مع التبديل التلقائي يحافظ على توفر المساعد دون التنازل عن قواعد المحكّم السابقة.

سواء في كشف الصور خارج التوزيع أو في مسارات عمل الوكلاء البرمجيين، تأتي الموثوقية من تحديد النقطة التي تتوقف عندها صلاحية النموذج.
        `,
      },
    },
  },
  {
    slug: 'ood-diffusion-thesis',
    date: '2026-07-12',
    ogImage: '/og-ood-diffusion-thesis.png',
    lastModified: '2026-11-13',
    citation: {
      title:
        'Conditional Diffusion Models as Generative Classifiers for Out-of-Distribution Detection in Inkjet Print Quality Control',
      date: '2026-07-12',
      pdfUrl: 'https://ahmed-3m.github.io/Mohammed_Ahmed_Thesis_Diffusion_OOD_Detection.pdf',
    },
    translations: {
      en: {
        title: 'How I Reached 99.03% ± 0.07% AUROC (3-seed mean) on OOD Detection with Conditional Diffusion Models',
        excerpt:
          "My master's thesis at JKU Linz introduced class-conditional separation loss into conditional diffusion models used as generative classifiers, reaching 99.03% ± 0.07% AUROC (3-seed mean) on CIFAR-10 and adding a stable +6.5pp over the non-separated baseline.",
        tags: ['Diffusion Models', 'OOD Detection', 'Deep Learning', 'PyTorch', 'CIFAR-10', 'Generative Models'],
        readingTime: '14 min read',
        faq: [
          {
            question: 'What result did the thesis achieve on CIFAR-10?',
            answer:
              'The best averaged result was 99.03% +/- 0.07% AUROC across three seeds. Seed-42 reached 98.98% within-CIFAR and generalized zero-shot to five external OOD benchmarks.',
          },
          {
            question: 'What is the separation loss?',
            answer:
              'It is an extra training term that pushes the two class-conditional noise predictions apart, making the reconstruction-error gap more discriminative and much more stable across seeds.',
          },
          {
            question: 'Why does this matter?',
            answer:
              'It turns a seed-sensitive generative OOD detector into a much more reliable one, which matters if the method is meant to become a real safety layer instead of a one-off experiment.',
          },
        ],
        content: `
## The Problem

Out-of-distribution detection is the part of a system that says, "this input does not belong to what I was trained on." In practice that means catching unusual inputs before a model makes a confident wrong decision. For any safety-relevant AI pipeline, that ability matters as much as raw accuracy.

In my master's thesis at JKU Linz, supervised by Prof. Sepp Hochreiter and Claus Hofmann, I studied whether a **conditional diffusion model** can act as a **generative classifier** for OOD detection instead of just generating images.

## The Core Idea

The model reconstructs an image under two competing class conditions. If the image is truly in-distribution, the matching condition should reconstruct it better. If the image is unusual, both explanations should struggle and the reconstruction gap becomes the anomaly signal.

The baseline already worked, but it had a frustrating weakness: it was highly seed-sensitive. At λ = 0.0, the average AUROC was **92.52% +/- 11.07%**, which means some seeds looked excellent and some collapsed badly.

## My Contribution: Separation Loss

I introduced a **class-conditional separation loss** that pushes the conditional noise predictions apart during training:

\`\`\`python
loss = L_diffusion + lambda * L_separation
\`\`\`

The point is simple: if the two explanations become more distinct, the reconstruction-error difference becomes clearer. That makes the OOD score easier to trust.

## Results

The best setting was **λ = 0.02**. Averaged across three independent seeds, it reached:

- **99.03% +/- 0.07% AUROC** (3-seed mean) on CIFAR-10
- **+6.5 percentage points** over the non-separated baseline
- much lower cross-seed standard deviation than the baseline

For a concrete reproducible run, seed-42 achieved:

- **98.98% AUROC** (seed 42) on the within-CIFAR split
- **90.50%-96.97%** zero-shot generalization across CIFAR-100, Places365, FashionMNIST, Textures, and SVHN

## Why I Care About This Result

The important part is not only that the score went up. The important part is that the cross-seed standard deviation collapsed. Moving from a fragile 92.52% +/- 11.07% to a stable 99.03% +/- 0.07% (both 3-seed means) is the difference between "interesting research result" and "plausible building block for a real safety system."

## Cross-Domain Reality Check

I also transferred the same idea to industrial print-quality control on the public FTI_Zer0P benchmark. There, the crop-based YOLO + CDM baseline reached **0.8673 +/- 0.0230 AUROC** under strict 5-fold cross-validation, while separation loss did **not** significantly improve performance after Holm correction.

That was a valuable result too. It showed that the mechanism transfers strongly in semantic image space like CIFAR-10, but not automatically to small, texture-heavy manufacturing data. Knowing where a method stops helping is part of doing honest research.

## Stack and Artifacts

- PyTorch + PyTorch Lightning
- DDPM U-Net with class conditioning
- Hydra + Weights & Biases
- JKU GPU infrastructure

Public artifacts:

- Thesis PDF: https://ahmed-3m.github.io/Mohammed_Ahmed_Thesis_Diffusion_OOD_Detection.pdf
- Code: https://github.com/ahmed-3m/DiffusionOOD
- Industrial transfer: https://github.com/ahmed-3m/InkjetOOD
        `,
      },
      de: {
        title: 'Wie ich mit konditionalen Diffusionsmodellen 99,03 % ± 0,07 % AUROC (3-Seed-Mittel) für OOD-Erkennung erreicht habe',
        excerpt:
          'Meine Masterarbeit an der JKU Linz führte eine class-conditional separation loss in konditionale Diffusionsmodelle als generative Klassifikatoren ein und erreichte 99,03 % ± 0,07 % AUROC (3-Seed-Mittel) auf CIFAR-10 sowie einen stabilen Gewinn von +6.5 Prozentpunkten gegenüber der Basis ohne Separation.',
        tags: ['Diffusionsmodelle', 'OOD-Erkennung', 'Deep Learning', 'PyTorch', 'CIFAR-10', 'Generative Modelle'],
        readingTime: '14 Min. Lesezeit',
        faq: [
          {
            question: 'Welches Ergebnis wurde auf CIFAR-10 erreicht?',
            answer:
              'Der beste Mittelwert über drei Seeds lag bei 99.03% +/- 0.07% AUROC. Seed-42 erreichte 98.98% innerhalb von CIFAR und generalisierte zero-shot auf fünf externe OOD-Benchmarks.',
          },
          {
            question: 'Was ist die Separation Loss?',
            answer:
              'Das ist ein zusätzlicher Trainingsterm, der die beiden class-conditional noise predictions auseinanderzieht und damit die Rekonstruktionsfehler-Differenz klarer und stabiler macht.',
          },
          {
            question: 'Warum ist das wichtig?',
            answer:
              'Weil aus einem seed-sensitiven OOD-Detektor ein deutlich verlässlicherer wird. Genau diese Stabilität entscheidet, ob eine Methode später produktionsnah nutzbar ist.',
          },
        ],
        content: `
## Das Problem

OOD-Erkennung ist der Teil eines Systems, der sagt: "Dieses Eingabebeispiel gehört nicht zu dem, worauf ich trainiert wurde." In sicherheitskritischen Anwendungen ist das genauso wichtig wie die eigentliche Klassifikationsleistung.

In meiner Masterarbeit an der JKU Linz, betreut von Prof. Sepp Hochreiter und Claus Hofmann, habe ich untersucht, ob ein **konditionales Diffusionsmodell** als **generativer Klassifikator** für OOD-Erkennung eingesetzt werden kann.

## Die Grundidee

Das Modell rekonstruiert ein Bild unter zwei konkurrierenden Klassenbedingungen. Wenn das Bild wirklich zur Verteilung gehört, sollte die passende Bedingung besser rekonstruieren. Ist das Bild ungewöhnlich, werden beide Erklärungen schlechter und die Lücke im Rekonstruktionsfehler wird zum Anomaliesignal.

Die Basisvariante funktionierte bereits, hatte aber ein ernstes Problem: starke Seed-Abhängigkeit. Bei λ = 0.0 lag der Mittelwert nur bei **92.52% +/- 11.07% AUROC**. Einige Seeds sahen sehr gut aus, andere brachen deutlich ein.

## Mein Beitrag: Separation Loss

Ich habe eine **class-conditional separation loss** eingeführt, die die konditionalen Noise-Vorhersagen während des Trainings auseinanderdrückt:

\`\`\`python
loss = L_diffusion + lambda * L_separation
\`\`\`

Wenn die beiden Erklärungen klarer getrennt sind, wird auch die Rekonstruktionsfehler-Differenz klarer. Genau dadurch wird der OOD-Score robuster.

## Ergebnisse

Die beste Einstellung war **λ = 0.02**. Über drei unabhängige Seeds ergab sich:

- **99.03% +/- 0.07% AUROC** (3-Seed-Mittel) auf CIFAR-10
- **+6.5 Prozentpunkte** gegenüber der Basis ohne Separation
- deutlich geringere Standardabweichung über Seeds

Ein reproduzierbarer Seed-42 Lauf erreichte:

- **98.98% AUROC** (Seed 42) im within-CIFAR Setting
- **90.50%-96.97%** zero-shot Generalisierung auf CIFAR-100, Places365, FashionMNIST, Textures und SVHN

## Warum dieses Ergebnis wichtig ist

Entscheidend ist nicht nur der höhere Score. Entscheidend ist der starke Rückgang der Standardabweichung. Der Schritt von 92.52% +/- 11.07% zu 99.03% +/- 0.07% (jeweils 3-Seed-Mittel) trennt eine interessante Idee von einer deutlich glaubwürdigeren Sicherheitskomponente.

## Transfer in die Industrie

Ich habe denselben Ansatz auch auf industrielle Druckqualitätskontrolle mit dem öffentlichen FTI_Zer0P Benchmark übertragen. Dort erreichte die crop-basierte YOLO + CDM Basis **0.8673 +/- 0.0230 AUROC** unter strenger 5-facher Kreuzvalidierung, während die Separation Loss nach Holm-Korrektur **keine** signifikante Verbesserung brachte.

Auch das war ein wichtiges Ergebnis. Es zeigt, dass der Mechanismus in semantischen Bildräumen wie CIFAR-10 stark hilft, aber nicht automatisch auf kleine, texturlastige Produktionsdaten übergeht.

## Stack und Artefakte

- PyTorch + PyTorch Lightning
- DDPM U-Net mit Klassenkonditionierung
- Hydra + Weights & Biases
- JKU GPU-Infrastruktur

Öffentliche Artefakte:

- Thesis PDF: https://ahmed-3m.github.io/Mohammed_Ahmed_Thesis_Diffusion_OOD_Detection.pdf
- Code: https://github.com/ahmed-3m/DiffusionOOD
- Industrieller Transfer: https://github.com/ahmed-3m/InkjetOOD
        `,
      },
      fr: {
        title: "Comment j'ai atteint 99,03 % ± 0,07 % AUROC (moyenne 3 seeds) pour la détection OOD avec des modèles de diffusion conditionnels",
        excerpt:
          "Mon mémoire de master à JKU Linz a introduit une class-conditional separation loss dans des modèles de diffusion conditionnels utilisés comme classificateurs génératifs, atteignant 99,03 % ± 0,07 % AUROC (moyenne 3 seeds) sur CIFAR-10 avec un gain stable de +6.5 points face à la baseline sans séparation.",
        tags: ['Modèles de diffusion', 'Détection OOD', 'Deep Learning', 'PyTorch', 'CIFAR-10', 'Modèles génératifs'],
        readingTime: '14 min de lecture',
        faq: [
          {
            question: 'Quel résultat a été obtenu sur CIFAR-10 ?',
            answer:
              'Le meilleur résultat moyen est de 99.03% +/- 0.07% AUROC (moyenne 3 seeds). Le seed-42 a atteint 98.98% dans le split CIFAR et a généralisé zero-shot à cinq benchmarks externes.',
          },
          {
            question: "Qu'est-ce que la separation loss ?",
            answer:
              "C'est un terme d'entraînement supplémentaire qui éloigne les deux prédictions conditionnelles de bruit pour rendre le score basé sur l'erreur de reconstruction plus discriminant et plus stable.",
          },
          {
            question: 'Pourquoi ce résultat compte-t-il ?',
            answer:
              "Parce qu'il transforme une méthode très sensible au seed en détecteur beaucoup plus fiable, ce qui est crucial si l'on veut utiliser la méthode comme vraie couche de sécurité.",
          },
        ],
        content: `
## Le problème

La détection out-of-distribution est la capacité d'un système à dire : "cette entrée ne ressemble pas à ce que j'ai vu pendant l'entraînement". Dans un système IA réel, cette capacité est une propriété de sûreté, pas un détail annexe.

Dans mon mémoire de master à JKU Linz, sous la supervision du Prof. Sepp Hochreiter et de Claus Hofmann, j'ai étudié si un **modèle de diffusion conditionnel** pouvait jouer le rôle d'un **classificateur génératif** pour la détection OOD.

## L'idée centrale

Le modèle reconstruit une image sous deux conditions de classe concurrentes. Si l'image est normale, la bonne condition doit mieux la reconstruire. Si l'image est inhabituelle, les deux explications se dégradent et l'écart entre les erreurs de reconstruction devient le signal d'anomalie.

La baseline fonctionnait déjà, mais avec une forte sensibilité au seed. À λ = 0.0, la moyenne n'était que de **92.52% +/- 11.07% AUROC**.

## Ma contribution : la separation loss

J'ai introduit une **class-conditional separation loss** qui pousse les prédictions conditionnelles de bruit à s'éloigner :

\`\`\`python
loss = L_diffusion + lambda * L_separation
\`\`\`

Le principe est simple : des explications mieux séparées produisent un écart d'erreur de reconstruction plus lisible, donc un score OOD plus robuste.

## Résultats

Le meilleur réglage était **λ = 0.02**. Sur trois seeds indépendants :

- **99.03% +/- 0.07% AUROC** (moyenne 3 seeds) sur CIFAR-10
- **+6.5 points** face à la baseline sans séparation
- un écart-type très fortement réduit entre seeds

Le seed-42 a atteint :

- **98.98% AUROC** (seed 42) dans le cadre within-CIFAR
- **90.50%-96.97%** de généralisation zero-shot sur CIFAR-100, Places365, FashionMNIST, Textures et SVHN

## Pourquoi ce résultat est fort

Le point clé n'est pas seulement l'augmentation du score. C'est surtout l'effondrement de l'écart-type. Passer de 92.52% +/- 11.07% à 99.03% +/- 0.07% (moyennes 3 seeds) signifie passer d'une méthode fragile à une approche bien plus crédible pour une utilisation réelle.

## Transfert vers l'industrie

J'ai ensuite appliqué la même idée à l'inspection de qualité industrielle sur le benchmark public FTI_Zer0P. La baseline YOLO + CDM sur crops a obtenu **0.8673 +/- 0.0230 AUROC** en validation croisée stricte à 5 plis, tandis que la separation loss n'a pas apporté d'amélioration statistiquement significative après correction de Holm.

Ce résultat est important lui aussi : l'idée transfère très bien dans un espace sémantique comme CIFAR-10, mais pas automatiquement vers des textures industrielles fines et peu abondantes.

## Stack et artefacts

- PyTorch + PyTorch Lightning
- DDPM U-Net conditionnel
- Hydra + Weights & Biases
- Infrastructure GPU JKU

Artefacts publics :

- Mémoire PDF : https://ahmed-3m.github.io/Mohammed_Ahmed_Thesis_Diffusion_OOD_Detection.pdf
- Code : https://github.com/ahmed-3m/DiffusionOOD
- Transfert industriel : https://github.com/ahmed-3m/InkjetOOD
        `,
      },
      es: {
        title: 'Cómo alcancé 99.03% ± 0.07% AUROC (media de 3 seeds) en detección OOD con modelos de difusión condicional',
        excerpt:
          'Mi tesis de máster en JKU Linz introdujo una class-conditional separation loss en modelos de difusión condicional usados como clasificadores generativos, alcanzando 99.03% ± 0.07% AUROC (media de 3 seeds) en CIFAR-10 y una mejora estable de +6.5 puntos sobre la base sin separación.',
        tags: ['Modelos de difusión', 'Detección OOD', 'Deep Learning', 'PyTorch', 'CIFAR-10', 'Modelos generativos'],
        readingTime: '14 min de lectura',
        faq: [
          {
            question: '¿Qué resultado se logró en CIFAR-10?',
            answer:
              'El mejor promedio sobre tres semillas fue 99.03% +/- 0.07% AUROC. La seed-42 logró 98.98% dentro de CIFAR y generalizó zero-shot a cinco benchmarks externos.',
          },
          {
            question: '¿Qué es la separation loss?',
            answer:
              'Es un término extra de entrenamiento que separa las dos predicciones condicionales de ruido para que la diferencia de error de reconstrucción sea más clara y estable.',
          },
          {
            question: '¿Por qué importa este resultado?',
            answer:
              'Porque convierte un detector generativo muy sensible a la semilla en uno mucho más confiable, algo clave si se quiere usar como capa real de seguridad.',
          },
        ],
        content: `
## El problema

La detección out-of-distribution es la capacidad de un sistema para decir: "esta entrada no pertenece a lo que vi durante el entrenamiento". En un sistema de IA real, eso es una propiedad de seguridad.

En mi tesis de máster en JKU Linz, bajo la supervisión del Prof. Sepp Hochreiter y Claus Hofmann, estudié si un **modelo de difusión condicional** podía usarse como **clasificador generativo** para detección OOD.

## La idea central

El modelo reconstruye una imagen bajo dos condiciones de clase rivales. Si la imagen es normal, la condición correcta debe reconstruirla mejor. Si la imagen es rara, ambas explicaciones fallan y la brecha entre errores de reconstrucción se vuelve la señal de anomalía.

La versión base ya funcionaba, pero tenía un problema serio: mucha sensibilidad a la semilla. Con λ = 0.0, el promedio fue **92.52% +/- 11.07% AUROC**.

## Mi contribución: separation loss

Introduje una **class-conditional separation loss** que empuja a separar las predicciones condicionales de ruido:

\`\`\`python
loss = L_diffusion + lambda * L_separation
\`\`\`

Si las dos explicaciones son más distintas, la diferencia de error de reconstrucción es más clara y el puntaje OOD se vuelve más robusto.

## Resultados

La mejor configuración fue **λ = 0.02**. En tres semillas independientes:

- **99.03% +/- 0.07% AUROC** (media de 3 seeds) en CIFAR-10
- **+6.5 puntos porcentuales** sobre la base sin separación
- una desviación estándar mucho menor entre semillas

La seed-42 logró:

- **98.98% AUROC** (semilla 42) en el escenario within-CIFAR
- **90.50%-96.97%** de generalización zero-shot en CIFAR-100, Places365, FashionMNIST, Textures y SVHN

## Por qué este resultado es importante

Lo importante no es solo subir el puntaje. Lo importante es reducir drásticamente la desviación estándar. Pasar de 92.52% +/- 11.07% a 99.03% +/- 0.07% (medias de 3 seeds) significa pasar de una heurística frágil a un componente de seguridad mucho más creíble.

## Transferencia industrial

También apliqué la misma idea al control de calidad industrial en el benchmark público FTI_Zer0P. Allí, la base YOLO + CDM por crops obtuvo **0.8673 +/- 0.0230 AUROC** con validación cruzada estricta de 5 folds, mientras que la separation loss no mejoró de forma significativa tras la corrección de Holm.

Ese resultado también fue valioso. Mostró que el mecanismo ayuda mucho en espacios semánticos como CIFAR-10, pero no se transfiere automáticamente a texturas industriales pequeñas y complejas.

## Stack y artefactos

- PyTorch + PyTorch Lightning
- DDPM U-Net condicionado por clase
- Hydra + Weights & Biases
- Infraestructura GPU de JKU

Artefactos públicos:

- PDF de tesis: https://ahmed-3m.github.io/Mohammed_Ahmed_Thesis_Diffusion_OOD_Detection.pdf
- Codigo: https://github.com/ahmed-3m/DiffusionOOD
- Transferencia industrial: https://github.com/ahmed-3m/InkjetOOD
        `,
      },
      ar: {
        title: 'كيف وصلت إلى \u206699.03%\u00a0±\u00a00.07% AUROC\u2069 (متوسط 3 بذور) في كشف OOD باستخدام نماذج الانتشار الشرطية',
        excerpt:
          'قدمت رسالتي في JKU Linz خسارة فصل شرطية داخل نماذج الانتشار الشرطية المستخدمة كمصنفات توليدية، وحققت \u206699.03%\u00a0±\u00a00.07% AUROC\u2069 (متوسط 3 بذور) على CIFAR-10 مع تحسن ثابت قدره +6.5 نقطة مقارنة بالخط الأساسي من دون الفصل.',
        tags: ['نماذج الانتشار', 'كشف OOD', 'التعلم العميق', 'PyTorch', 'CIFAR-10', 'نماذج توليدية'],
        readingTime: '14 دقيقة قراءة',
        faq: [
          {
            question: 'ما النتيجة التي حققتها الرسالة على CIFAR-10؟',
            answer:
              'أفضل متوسط عبر ثلاث بذور كان 99.03% +/- 0.07% AUROC. أما seed-42 فحقق 98.98% داخل CIFAR وعمم zero-shot على خمسة benchmarks خارجية.',
          },
          {
            question: 'ما هي separation loss؟',
            answer:
              'هي حد إضافي في التدريب يدفع تنبؤي الضوضاء الشرطيين بعيداً عن بعضهما، بحيث تصبح فجوة خطأ إعادة البناء أوضح وأكثر ثباتاً.',
          },
          {
            question: 'لماذا هذه النتيجة مهمة؟',
            answer:
              'لأنها تحول كاشفاً حساساً جداً للبذرة إلى كاشف أكثر موثوقية، وهذا مهم إذا أردنا استخدامه كطبقة أمان حقيقية.',
          },
        ],
        content: `
## المشكلة

كشف out-of-distribution هو الجزء الذي يقول: "هذه العينة لا تشبه ما تدربت عليه". في الأنظمة الحقيقية، هذه ليست ميزة جانبية بل خاصية أمان أساسية.

في رسالتي للماجستير في JKU Linz تحت إشراف Prof. Sepp Hochreiter وClaus Hofmann، درست ما إذا كان **نموذج انتشار شرطي** يمكن أن يعمل كـ **مصنف توليدي** لكشف OOD.

## الفكرة الأساسية

يقوم النموذج بإعادة بناء الصورة تحت شرطين مختلفين للفئة. إذا كانت الصورة طبيعية، فيجب أن ينجح الشرط الصحيح أكثر. وإذا كانت غير مألوفة، فإن التفسيرين يضعفان وتصبح فجوة خطأ إعادة البناء هي إشارة الشذوذ.

النسخة الأساسية كانت جيدة، لكنها عانت من مشكلة واضحة: حساسية كبيرة للبذرة. عند λ = 0.0 كان المتوسط **92.52% +/- 11.07% AUROC**.

## مساهمتي: separation loss

أضفت **class-conditional separation loss** تدفع تنبؤات الضوضاء الشرطية بعيداً عن بعضها:

\`\`\`python
loss = L_diffusion + lambda * L_separation
\`\`\`

عندما تصبح التفسيرات أبعد عن بعضها، تصبح فجوة خطأ إعادة البناء أوضح، وبالتالي تصبح درجة OOD أكثر ثباتاً.

## النتائج

أفضل إعداد كان **λ = 0.02**. عبر ثلاث بذور مستقلة وصلنا إلى:

- **99.03% +/- 0.07% AUROC** (متوسط 3 بذور) على CIFAR-10
- **+6.5 نقطة مئوية** فوق الخط الأساسي بدون فصل
- انخفاض كبير جداً في الانحراف المعياري بين البذور

أما seed-42 فحقق:

- **98.98% AUROC** (البذرة 42) في within-CIFAR
- **90.50%-96.97%** تعميماً zero-shot على CIFAR-100 وPlaces365 وFashionMNIST وTextures وSVHN

## لماذا هذه النتيجة مهمة

الأهم ليس فقط ارتفاع الدرجة، بل انهيار الانحراف المعياري. الانتقال من 92.52% +/- 11.07% إلى 99.03% +/- 0.07% (متوسط 3 بذور) يعني الانتقال من فكرة بحثية هشة إلى مكون أكثر مصداقية كنظام أمان.

## الاختبار عبر المجال الصناعي

طبقت الفكرة نفسها أيضاً على مراقبة جودة الطباعة الصناعية في benchmark العام FTI_Zer0P. هناك وصل خط YOLO + CDM المعتمد على crops إلى **0.8673 +/- 0.0230 AUROC** مع تحقق تقاطعي صارم من 5 طيات، بينما لم تحقق separation loss تحسناً ذا دلالة إحصائية بعد Holm correction.

وهذه أيضاً نتيجة مهمة، لأنها توضح أن الفكرة تعمل بقوة في فضاءات دلالية مثل CIFAR-10، لكنها لا تنتقل تلقائياً إلى بيانات صناعية صغيرة وغنية بالملمس.

## الأدوات والروابط

- PyTorch + PyTorch Lightning
- DDPM U-Net مع class conditioning
- Hydra + Weights & Biases
- بنية GPU في JKU

الروابط العامة:

- PDF الرسالة: https://ahmed-3m.github.io/Mohammed_Ahmed_Thesis_Diffusion_OOD_Detection.pdf
- الكود: https://github.com/ahmed-3m/DiffusionOOD
- النقل الصناعي: https://github.com/ahmed-3m/InkjetOOD
        `,
      },
    },
  },
  {
    slug: 'diffusion-models-anomaly-detection',
    date: '2024-11-20',
    ogImage: '/og-diffusion-models-anomaly-detection.png',
    lastModified: '2026-11-22',
    translations: {
      en: {
        title: 'Diffusion Models for Industrial Defect Detection on PROFACTOR Zer0P Data',
        excerpt:
          'How I evaluated a two-stage YOLOv8m detector and conditional diffusion pipeline on the FTI_Zer0P benchmark under strict 5-fold image-level cross-validation, reaching a 0.8673 ± 0.0230 AUROC baseline and mapping where separation loss does not transfer.',
        tags: ['Diffusion Models', 'Anomaly Detection', 'Industrial AI', 'YOLOv8', 'Quality Control'],
        readingTime: '11 min read',
        faq: [
          {
            question: 'What result did the industrial system achieve?',
            answer:
              'On the public FTI_Zer0P benchmark under strict 5-fold image-level CV across 573 source-image groups (6,408 128×128 crops), the λ = 0.0 baseline reached 0.8673 ± 0.0230 AUROC (0.8094 ± 0.0151 accuracy, K=100).',
          },
          {
            question: 'What was the architecture?',
            answer:
              'A two-stage pipeline: Stage 1 runs a YOLOv8m detector (25.86M params in yolo_best.pt; thesis PDF erratum prints YOLOv8n) to localize 8 print feature types into 128×128 crops, and Stage 2 runs a multi-head conditional diffusion U-Net (AdaGN) as the generative classifier.',
          },
          {
            question: 'Did separation loss help here too?',
            answer:
              'Not significantly. Across λ ∈ {0.01, 0.02, 0.05}, scores stayed within the cross-fold standard deviation and failed Holm-corrected significance testing — showing where natural-image gains stop transferring.',
          },
        ],
        content: `
## Industrial Context

At PROFACTOR GmbH in Austria, I worked on machine vision for inkjet-printed building components under the Zer0P initiative. The goal was clear: inspect printed features reliably on a small, heterogeneous industrial dataset.

## The Two-Stage Pipeline

The public **InkjetOOD** evaluation uses a **Stage-1 YOLOv8m detector + Stage-2 conditional diffusion model** pipeline on **FTI_Zer0P**:

1. **Stage 1 (YOLOv8m detector):** Localizes 8 structured feature types (angle, dist1, dist6, dots, edge1–4) from 1920×1080 frames at 640×640 input and crops each region to **128×128 RGB** (**6,408 crops** across **573 source-image groups**). *(Thesis PDF erratum: the thesis text identifies the detector as YOLOv8n, while the released checkpoint \`yolo_best.pt\` is YOLOv8m with 25.86M parameters verified from \`train_args\`.)*
2. **Stage 2 (Multi-head CDM):** A conditional diffusion U-Net (\`NoisePredictorV3\` with AdaGN feature-type embeddings) models normal vs. defective crops per feature category.
3. **Anomaly scoring:** Differential reconstruction error \`s_OOD(x) = ê_0(x) - ê_1(x)\` averaged across \`K = 100\` Monte Carlo timesteps scores each crop.

## Why the Setting Was Hard

- Only **573 source-image groups** (expanded into **6,408** feature crops)
- Strong heterogeneity and class imbalance across the 8 feature types (e.g. Angle at 9.67:1 GOOD:BAD)
- Multiple crops originate from the same physical print, requiring strict **image-level** fold grouping to prevent data leakage

## Results on Public FTI_Zer0P

Evaluated under strict **5-fold stratified image-level cross-validation** at \`λ = 0.0\` (\`K = 100\`):

- **0.8673 ± 0.0230 AUROC** overall baseline (5-fold CV)
- **0.8094 ± 0.0151 accuracy** and **0.5631 ± 0.1697 FPR@95%TPR**
- Strongest per-feature AUROC on **Dots (0.9557 ± 0.0353)** and **Distance 6 (0.9362 ± 0.0666)**, with higher spread on sparse features such as **Angle (0.8166 ± 0.1381)** and **Edge 3 (0.7441 ± 0.0757)**

## What I Learned About Transfer

The most honest finding was where separation loss stopped helping. On CIFAR-10 airplane-vs-rest, \`λ = 0.02\` lifted mean AUROC by +6.5 pp and collapsed seed variance. On FTI_Zer0P, non-zero separation weights (\`0.8628 ± 0.0286\` at \`λ=0.01\`, \`0.8510 ± 0.0326\` at \`λ=0.02\`, \`0.8670 ± 0.0256\` at \`λ=0.05\`) stayed within fold spread and were non-significant after Holm correction (\`p > 0.05\`).

## Engineering Takeaways

- Image-level fold splitting is non-negotiable whenever a detector extracts multiple crops per frame
- Per-feature reporting reveals failure modes hidden by a single aggregate metric
- Public code, weights, and thesis documentation make negative transfer findings genuinely useful

Artifacts:

- M.Sc. Thesis PDF (source of the 0.8673 ± 0.0230 AUROC 5-fold CV baseline): https://ahmed-3m.github.io/Mohammed_Ahmed_Thesis_Diffusion_OOD_Detection.pdf
- Early Technical Report PDF (2024, negative result): https://ahmed-3m.github.io/Diffusion-Based%20Multi-class%20Defect%20Detection.pdf
- Code: https://github.com/ahmed-3m/InkjetOOD
- Weights: https://huggingface.co/ahmed-3m/InkjetOOD
        `,
      },
      de: {
        title: 'Diffusionsmodelle für industrielle Defekterkennung auf Zer0P-Daten von PROFACTOR',
        excerpt:
          'Wie ich eine zweistufige Pipeline aus YOLOv8m-Detektor und konditionalem Diffusionsmodell auf FTI_Zer0P unter strenger 5-facher bildbasierter Kreuzvalidierung evaluiert habe (0.8673 ± 0.0230 AUROC Baseline).',
        tags: ['Diffusionsmodelle', 'Anomalieerkennung', 'Industrielle KI', 'YOLOv8', 'Qualitätskontrolle'],
        readingTime: '11 Min. Lesezeit',
        faq: [
          {
            question: 'Welches Ergebnis erreichte das industrielle System?',
            answer:
              'Auf dem öffentlichen FTI_Zer0P Benchmark unter strenger 5-facher bildbasierter Kreuzvalidierung über 573 Quellbild-Gruppen (6.408 128×128-Ausschnitte) erreichte die λ = 0.0 Baseline 0.8673 ± 0.0230 AUROC (0.8094 ± 0.0151 Genauigkeit, K=100).',
          },
          {
            question: 'Wie sah die Architektur aus?',
            answer:
              'Eine zweistufige Pipeline: Stufe 1 nutzt einen YOLOv8m-Detektor (25,86 Mio. Parameter in yolo_best.pt; Thesis-PDF-Erratum nennt YOLOv8n), der 8 Druckmerkmalstypen in 128×128-Crops lokalisiert; Stufe 2 klassifiziert per Multi-Head-Konditional-Diffusion (AdaGN).',
          },
          {
            question: 'Half die Separation Loss auch hier?',
            answer:
              'Nicht signifikant. Bei λ ∈ {0.01, 0.02, 0.05} blieben die Werte innerhalb der Fold-Streuung und zeigten nach Holm-Korrektur keinen signifikanten Vorteil.',
          },
        ],
        content: `
## Industrieller Kontext

Bei PROFACTOR GmbH in Österreich arbeitete ich im Rahmen von Zer0P an Machine Vision für inkjet-bedruckte Bauteile. Die Datenbasis war begrenzt, die Defekte heterogen, und die Auswertung musste statistisch sauber auf Bildebene erfolgen.

## Die zweistufige Pipeline

Die öffentliche **InkjetOOD**-Evaluation kombiniert einen **Stufe-1-YOLOv8m-Detektor** mit einem **Stufe-2-Diffusionsklassifikator** auf **FTI_Zer0P**:

1. **Stufe 1 (YOLOv8m-Detektor):** Lokalisiert 8 strukturierte Merkmalstypen (angle, dist1, dist6, dots, edge1–4) in 1920×1080-Bildern bei 640×640-Eingang und schneidet sie auf **128×128 RGB** zu (**6.408 Crops** aus **573 Quellbild-Gruppen**). *(Thesis-PDF-Erratum: Der Text der Arbeit bezeichnet den Detektor als YOLOv8n; das veröffentlichte Gewicht \`yolo_best.pt\` ist laut \`train_args\` YOLOv8m mit 25,86 Mio. Parametern.)*
2. **Stufe 2 (Multi-Head CDM):** Ein konditionales Diffusions-U-Net (\`NoisePredictorV3\` mit AdaGN-Embeddings pro Merkmalstyp) modelliert normale vs. fehlerhafte Crops.
3. **Anomalie-Score:** Die Rekonstruktionsfehler-Differenz \`s_OOD(x) = ê_0(x) - ê_1(x)\` über \`K = 100\` Monte-Carlo-Schritte bewertet jeden Ausschnitt.

## Warum das Setting schwierig war

- Nur **573 Quellbild-Gruppen** (erweitert auf **6.408** Merkmals-Crops)
- Starke Heterogenität und Ungleichgewicht zwischen den 8 Merkmalstypen (z. B. Angle 9,67:1 GOOD:BAD)
- Mehrere Crops stammen vom selben Bauteilbild — daher strikte **bildbasierte** Fold-Trennung gegen Data Leakage

## Ergebnisse auf FTI_Zer0P

Unter strenger **5-facher stratifizierter bildbasierter Kreuzvalidierung** bei \`λ = 0.0\` (\`K = 100\`):

- **0.8673 ± 0.0230 AUROC** Gesamt-Baseline (5-fach-CV)
- **0.8094 ± 0.0151 Genauigkeit** und **0.5631 ± 0.1697 FPR@95%TPR**
- Stärkste Einzelwerte bei **Dots (0.9557 ± 0.0353)** und **Distance 6 (0.9362 ± 0.0666)**; größere Streuung bei dünn besetzten Merkmalen wie **Angle (0.8166 ± 0.1381)** und **Edge 3 (0.7441 ± 0.0757)**

## Was ich über Transfer gelernt habe

Eine zentrale Erkenntnis war, wo die Separation Loss aufhört zu helfen. Auf CIFAR-10 brachte \`λ = 0.02\` +6.5 Prozentpunkte und minimale Seed-Streuung. Auf FTI_Zer0P lagen alle \`λ > 0\`-Läufe (\`0.8628 ± 0.0286\` bei \`λ=0.01\`, \`0.8510 ± 0.0326\` bei \`λ=0.02\`, \`0.8670 ± 0.0256\` bei \`λ=0.05\`) innerhalb der Fold-Streuung und blieben nach Holm-Korrektur nicht signifikant (\`p > 0.05\`).

## Engineering-Erkenntnisse

- Bildbasierte Fold-Trennung ist Pflicht, sobald ein Detektor mehrere Crops pro Aufnahme liefert
- Metriken pro Merkmalstyp decken Schwächen auf, die ein Gesamtwert verdeckt
- Offene Artefakte und ehrliche Nullresultate machen Ergebnisse prüfbar

Artefakte:

- Masterarbeit PDF (Quelle der Baseline 0.8673 ± 0.0230 AUROC, 5-fach-CV): https://ahmed-3m.github.io/Mohammed_Ahmed_Thesis_Diffusion_OOD_Detection.pdf
- Frühzeitiger Technikbericht PDF (2024, Negativergebnis): https://ahmed-3m.github.io/Diffusion-Based%20Multi-class%20Defect%20Detection.pdf
- Code: https://github.com/ahmed-3m/InkjetOOD
- Weights: https://huggingface.co/ahmed-3m/InkjetOOD
        `,
      },
      fr: {
        title: 'Modèles de diffusion pour la détection de défauts industriels sur les données Zer0P de PROFACTOR',
        excerpt:
          "Comment j'ai évalué une pipeline en deux étapes (détecteur YOLOv8m + diffusion conditionnelle) sur FTI_Zer0P avec validation croisée stricte par image source à 5 plis, obtenant une baseline de 0.8673 ± 0.0230 AUROC.",
        tags: ['Modèles de diffusion', "Détection d'anomalie", 'IA industrielle', 'YOLOv8', 'Contrôle qualité'],
        readingTime: '11 min de lecture',
        faq: [
          {
            question: 'Quel résultat le système industriel a-t-il obtenu ?',
            answer:
              'Sur le benchmark public FTI_Zer0P en validation croisée stricte par image source à 5 plis (573 groupes d’images, 6 408 crops 128×128), la baseline λ = 0.0 a atteint 0.8673 ± 0.0230 AUROC (0.8094 ± 0.0151 d’exactitude, K=100).',
          },
          {
            question: "Quelle était l'architecture ?",
            answer:
              'Une pipeline en deux étapes : la phase 1 utilise un détecteur YOLOv8m (25,86 M paramètres dans yolo_best.pt ; erratum PDF : YOLOv8n) pour localiser 8 types de motifs en crops 128×128, et la phase 2 un U-Net de diffusion conditionnel multi-têtes (AdaGN).',
          },
          {
            question: 'La separation loss a-t-elle aidé ici aussi ?',
            answer:
              "Pas de façon significative. Pour λ ∈ {0.01, 0.02, 0.05}, les scores restaient dans l'écart-type des plis après correction de Holm — montrant les limites du transfert inter-domaines.",
          },
        ],
        content: `
## Contexte industriel

Chez PROFACTOR GmbH en Autriche, j'ai travaillé dans le cadre du projet Zer0P sur la vision industrielle pour des composants imprimés par jet d'encre. Le jeu de données était limité, hétérogène et exigeait une validation sans fuite de données.

## La pipeline en deux étapes

L'évaluation publique **InkjetOOD** combine un **détecteur YOLOv8m (phase 1)** et un **classificateur génératif par diffusion conditionnelle (phase 2)** sur **FTI_Zer0P** :

1. **Phase 1 (Détecteur YOLOv8m) :** Localise 8 types de motifs structurés (angle, dist1, dist6, dots, edge1–4) sur des images 1920×1080 (entrée 640×640) et extrait **6 408 crops RGB 128×128** issus de **573 groupes d'images sources**. *(Erratum PDF du mémoire : le mémoire désigne le détecteur comme YOLOv8n, alors que le checkpoint publié \`yolo_best.pt\` est YOLOv8m avec 25,86 M paramètres vérifiés dans \`train_args\`.)*
2. **Phase 2 (CDM multi-têtes) :** Un U-Net de diffusion conditionnel (\`NoisePredictorV3\` avec conditionnement AdaGN par type de motif) apprend la reconstruction des crops normaux et défectueux.
3. **Score d'anomalie :** L'écart d'erreur de reconstruction \`s_OOD(x) = ê_0(x) - ê_1(x)\` sur \`K = 100\` pas Monte Carlo évalue chaque crop.

## Pourquoi le problème était difficile

- Seulement **573 groupes d'images sources** (expansés en **6 408** crops de motifs)
- Forte hétérogénéité et déséquilibre entre les 8 types (ex. Angle à 9,67:1 GOOD:BAD)
- Plusieurs crops proviennent de la même image : séparation stricte par **image source** obligatoire

## Résultats sur FTI_Zer0P public

En **validation croisée stratifiée par image à 5 plis** avec \`λ = 0.0\` (\`K = 100\`) :

- **0.8673 ± 0.0230 AUROC** (baseline globale, VC 5 plis)
- **0.8094 ± 0.0151 d'exactitude** et **0.5631 ± 0.1697 FPR@95%TPR**
- Meilleures performances sur **Dots (0.9557 ± 0.0353)** et **Distance 6 (0.9362 ± 0.0666)**, et plus forte variance sur **Angle (0.8166 ± 0.1381)** ou **Edge 3 (0.7441 ± 0.0757)**

## Ce que j'ai appris sur le transfert

Le constat le plus honnête concerne les limites de la separation loss. Sur CIFAR-10, \`λ = 0.02\` gagnait +6.5 points tout en stabilisant les seeds. Sur FTI_Zer0P, les valeurs \`λ > 0\` (\`0.8628 ± 0.0286\` à \`0.01\`, \`0.8510 ± 0.0326\` à \`0.02\`, \`0.8670 ± 0.0256\` à \`0.05\`) restaient dans la dispersion des plis et n'étaient pas significatives après correction de Holm (\`p > 0.05\`).

## Leçons d'ingénierie

- Le découpage par image source est indispensable dès qu'un détecteur extrait plusieurs crops par vue
- Les scores par type de motif révèlent ce qu'une moyenne globale masque
- Les artefacts publics donnent de la valeur même aux résultats négatifs

Artefacts :

- PDF du mémoire (source de la baseline 0.8673 ± 0.0230 AUROC, VC 5 plis) : https://ahmed-3m.github.io/Mohammed_Ahmed_Thesis_Diffusion_OOD_Detection.pdf
- Rapport technique précoce PDF (2024, résultat négatif) : https://ahmed-3m.github.io/Diffusion-Based%20Multi-class%20Defect%20Detection.pdf
- Code : https://github.com/ahmed-3m/InkjetOOD
- Weights : https://huggingface.co/ahmed-3m/InkjetOOD
        `,
      },
      es: {
        title: 'Modelos de difusión para detección de defectos industriales con datos Zer0P de PROFACTOR',
        excerpt:
          'Cómo evalué una pipeline de dos etapas (detector YOLOv8m + difusión condicional) en el benchmark FTI_Zer0P bajo validación cruzada estricta de 5 folds a nivel de imagen, logrando una base de 0.8673 ± 0.0230 AUROC.',
        tags: ['Modelos de difusión', 'Detección de anomalías', 'IA industrial', 'YOLOv8', 'Control de calidad'],
        readingTime: '11 min de lectura',
        faq: [
          {
            question: '¿Qué resultado logró el sistema industrial?',
            answer:
              'En el benchmark público FTI_Zer0P bajo validación cruzada estricta de 5 folds a nivel de imagen (573 grupos fuente, 6.408 recortes 128×128), la base con λ = 0.0 alcanzó 0.8673 ± 0.0230 AUROC (0.8094 ± 0.0151 de exactitud, K=100).',
          },
          {
            question: '¿Cuál era la arquitectura?',
            answer:
              'Una pipeline de dos etapas: la etapa 1 usa un detector YOLOv8m (25,86 M parámetros en yolo_best.pt; errata del PDF: YOLOv8n) para localizar 8 tipos de rasgos en recortes de 128×128, y la etapa 2 un U-Net de difusión condicional multi-cabeza (AdaGN).',
          },
          {
            question: '¿La separation loss también ayudó aquí?',
            answer:
              'No de forma significativa. Para λ ∈ {0.01, 0.02, 0.05}, los resultados quedaron dentro de la dispersión entre folds tras la corrección de Holm, delimitando el alcance de transferencia.',
          },
        ],
        content: `
## Contexto industrial

En PROFACTOR GmbH en Austria trabajé dentro del proyecto Zer0P en visión artificial para componentes impresos por inyección de tinta. El dataset era reducido y heterogéneo, exigiendo una evaluación rigurosa sin fugas de datos.

## La pipeline de dos etapas

La evaluación pública **InkjetOOD** combina un **detector YOLOv8m en etapa 1** con un **clasificador generativo por difusión condicional en etapa 2** sobre **FTI_Zer0P**:

1. **Etapa 1 (Detector YOLOv8m):** Localiza 8 tipos de rasgos impresos (angle, dist1, dist6, dots, edge1–4) en fotogramas 1920×1080 (entrada 640×640) y extrae **6.408 recortes RGB de 128×128** en **573 grupos de imágenes fuente**. *(Errata del PDF de la tesis: la tesis identifica el detector como YOLOv8n, pero el checkpoint publicado \`yolo_best.pt\` es YOLOv8m con 25,86 M parámetros verificados en \`train_args\`.)*
2. **Etapa 2 (CDM multi-cabeza):** Una U-Net de difusión condicional (\`NoisePredictorV3\` con condicionamiento AdaGN por tipo de rasgo) modela recortes normales frente a defectuosos.
3. **Puntuación de anomalía:** La diferencia de error de reconstrucción \`s_OOD(x) = ê_0(x) - ê_1(x)\` promediada en \`K = 100\` pasos de Monte Carlo puntúa cada recorte.

## Por qué el problema era difícil

- Solo **573 grupos de imágenes fuente** (expandidos a **6.408** recortes)
- Alta heterogeneidad y desbalanceo entre los 8 tipos (p. ej. Angle 9,67:1 GOOD:BAD)
- Varios recortes provienen de la misma captura, obligando a dividir los folds a **nivel de imagen fuente**

## Resultados en FTI_Zer0P público

Con **validación cruzada estratificada de 5 folds a nivel de imagen** (\`λ = 0.0\`, \`K = 100\`):

- **0.8673 ± 0.0230 AUROC** de línea base global (CV de 5 pliegues)
- **0.8094 ± 0.0151 de exactitud** y **0.5631 ± 0.1697 FPR@95%TPR**
- Mayor separación en **Dots (0.9557 ± 0.0353)** y **Distance 6 (0.9362 ± 0.0666)**, y mayor dispersión en rasgos escasos como **Angle (0.8166 ± 0.1381)** y **Edge 3 (0.7441 ± 0.0757)**

## Lo que aprendí sobre transferencia

La conclusión más honesta fue observar dónde dejaba de ayudar la separation loss. En CIFAR-10, \`λ = 0.02\` aportó +6.5 puntos y estabilidad entre semillas. En FTI_Zer0P, los ajustes \`λ > 0\` (\`0.8628 ± 0.0286\` en \`0.01\`, \`0.8510 ± 0.0326\` en \`0.02\`, \`0.8670 ± 0.0256\` en \`0.05\`) no superaron la variación entre folds ni la corrección de Holm (\`p > 0.05\`).

## Lecciones de ingeniería

- Dividir por imagen fuente es obligatorio cuando un detector genera múltiples recortes por imagen
- El desglose por tipo de rasgo evita que una media oculte debilidades concretas
- Publicar código, pesos y resultados negativos convierte las limitaciones en conocimiento útil

Artefactos:

- PDF de la tesis (fuente de la línea base 0.8673 ± 0.0230 AUROC, CV de 5 pliegues): https://ahmed-3m.github.io/Mohammed_Ahmed_Thesis_Diffusion_OOD_Detection.pdf
- PDF del informe técnico temprano (2024, resultado negativo): https://ahmed-3m.github.io/Diffusion-Based%20Multi-class%20Defect%20Detection.pdf
- Código: https://github.com/ahmed-3m/InkjetOOD
- Weights: https://huggingface.co/ahmed-3m/InkjetOOD
        `,
      },
      ar: {
        title: 'نماذج الانتشار لكشف العيوب الصناعية على بيانات Zer0P من PROFACTOR',
        excerpt:
          'كيف قيّمت خطاً من مرحلتين يجمع بين كاشف YOLOv8m ونموذج انتشار شرطي على معيار FTI_Zer0P بتحقق تقاطعي صارم من 5 طيات على مستوى الصورة الأصلية، محقّقاً خط أساس 0.8673 ± 0.0230 AUROC.',
        tags: ['نماذج الانتشار', 'كشف الشذوذ', 'الذكاء الاصطناعي الصناعي', 'YOLOv8', 'ضبط الجودة'],
        readingTime: '11 دقيقة قراءة',
        faq: [
          {
            question: 'ما النتيجة التي حققها النظام الصناعي؟',
            answer:
              'على معيار FTI_Zer0P العام مع تحقق تقاطعي صارم من 5 طيات على مستوى الصورة الأصلية عبر 573 مجموعة صور (6,408 قصاصات 128×128)، حقق خط الأساس عند λ = 0.0 مقياس 0.8673 ± 0.0230 AUROC (ودقة 0.8094 ± 0.0151، عند K=100).',
          },
          {
            question: 'ما هي البنية المستخدمة؟',
            answer:
              'نظام من مرحلتين: المرحلة الأولى تستخدم كاشف YOLOv8m (بـ 25.86 مليون معامل في yolo_best.pt؛ ورد سهواً YOLOv8n في نص PDF الرسالة) لتحديد 8 أنواع من الميزات واقتصاصها بأبعاد 128×128، والمرحلة الثانية شبكة U-Net انتشارية شرطية متعددة الرؤوس (AdaGN).',
          },
          {
            question: 'هل ساعدت separation loss هنا أيضاً؟',
            answer:
              'ليس بشكل ذي دلالة إحصائية. عند λ ∈ {0.01, 0.02, 0.05} بقيت النتائج ضمن تباين الطيات بعد تصحيح هولم، مما يوضح حدود انتقال المكاسب بين المجالات.',
          },
        ],
        content: `
## السياق الصناعي

في شركة PROFACTOR GmbH في النمسا عملت ضمن مشروع Zer0P على الرؤية الحاسوبية لمكونات بناء مطبوعة بنفث الحبر. كانت البيانات محدودة ومتنوعة، مما استلزم تقييماً إحصائياً صارماً خالياً من تسرب البيانات.

## خط العمل ذو المرحلتين

يجمع التقييم العام **InkjetOOD** بين **كاشف YOLOv8m في المرحلة الأولى** و**مصنف توليدي بالانتشار الشرطي في المرحلة الثانية** على مجموعة **FTI_Zer0P**:

1. **المرحلة الأولى (كاشف YOLOv8m):** يحدّد 8 أنواع من ميزات الطباعة (angle، dist1، dist6، dots، edge1–4) داخل إطارات 1920×1080 (بمدخل 640×640) ويقتطع **6,408 قصاصة RGB بأبعاد 128×128** عبر **573 مجموعة صور أصلية**. *(تصويب مطبعي في PDF الرسالة: يصف نص الرسالة الكاشف بأنه YOLOv8n، بينما النموذج المدرب المنشور \`yolo_best.pt\` هو YOLOv8m بـ 25.86 مليون معامل وفق \`train_args\`.)*
2. **المرحلة الثانية (CDM متعدد الرؤوس):** شبكة U-Net انتشارية شرطية (\`NoisePredictorV3\` مع تكييف AdaGN لكل نوع ميزة) تميّز بين القصاصات السليمة والمعيبة.
3. **حساب درجة الشذوذ:** يقيس فرق خطأ إعادة البناء \`s_OOD(x) = ê_0(x) - ê_1(x)\` عبر \`K = 100\` عينة مونت كارلو درجة كل قصاصة.

## لماذا كانت المهمة صعبة

- وجود **573 مجموعة صور أصلية** فقط (تنتج **6,408** قصاصة ميزات)
- تباين وعدم توازن كبيران بين الأنواع الثمانية (مثل Angle بنسبة 9.67:1 سليم:معيب)
- صدور عدة قصاصات من اللقطة نفسها مما يفرض التقسيم على **مستوى الصورة الأصلية** لمنع التسرب

## النتائج على FTI_Zer0P العام

بتحقق تقاطعي طبقي صارم من **5 طيات على مستوى الصورة** عند \`λ = 0.0\` (\`K = 100\`):

- **0.8673 ± 0.0230 AUROC** كخط أساس عام (تحقق متقاطع خماسي)
- **0.8094 ± 0.0151 دقة** و**0.5631 ± 0.1697 FPR@95%TPR**
- أقوى فصل في **Dots (0.9557 ± 0.0353)** و**Distance 6 (0.9362 ± 0.0666)**، مقابل تباين أعلى في الفئات الأقل وفرة مثل **Angle (0.8166 ± 0.1381)** و**Edge 3 (0.7441 ± 0.0757)**

## ما تعلمته عن النقل بين المجالات

النتيجة الأصدق كانت تحديد أين تتوقف خسارة الفصل عن تقديم فائدة. على CIFAR-10 حقق \`λ = 0.02\` زيادة +6.5 نقطة مئوية واستقراراً عالياً عبر البذور. أما على FTI_Zer0P فبقيت قيم \`λ > 0\` (\`0.8628 ± 0.0286\` عند \`0.01\`، \`0.8510 ± 0.0326\` عند \`0.02\`، \`0.8670 ± 0.0256\` عند \`0.05\`) ضمن تباين الطيات ولم تثبت دلالتها بعد تصحيح هولم (\`p > 0.05\`).

## دروس هندسية

- التقسيم على مستوى الصورة الأصلية ضروري متى استخرج الكاشف عدة قصاصات من كل إطار
- تحليل كل نوع ميزة يكشف تفاصيل يخفيها المتوسط العام
- مشاركة الكود والأوزان والرسالة تجعل النتائج السلبية قابلة للتحقق ومفيدة للباحثين

الروابط:

- PDF الرسالة (مصدر خط الأساس 0.8673 ± 0.0230 AUROC، تحقق متقاطع خماسي): https://ahmed-3m.github.io/Mohammed_Ahmed_Thesis_Diffusion_OOD_Detection.pdf
- PDF التقرير التقني المبكر (2024، نتيجة سلبية): https://ahmed-3m.github.io/Diffusion-Based%20Multi-class%20Defect%20Detection.pdf
- الكود: https://github.com/ahmed-3m/InkjetOOD
- الأوزان: https://huggingface.co/ahmed-3m/InkjetOOD
        `,
      },
    },
  },
  {
    slug: 'computer-vision-yolo-mastery',
    date: '2024-10-20',
    ogImage: '/og-computer-vision-yolo-mastery.png',
    lastModified: '2026-11-22',
    translations: {
      en: {
        title: 'YOLOv8m for Industrial Quality Control: Stage-1 Detection & Leakage-Free Splits',
        excerpt:
          'Engineering notes on using YOLOv8m as a Stage-1 feature detector and 128×128 cropper across 573 source-image groups on FTI_Zer0P, plus why image-level 5-fold CV mattered more than model tweaks.',
        tags: ['Computer Vision', 'YOLOv8', 'Industrial AI', 'PyTorch', 'Production ML'],
        readingTime: '10 min read',
        faq: [
          {
            question: 'Why use YOLOv8m as a Stage-1 feature detector and cropper?',
            answer:
              'Industrial inkjet frames (1920×1080) contain 8 localized feature types (dots, distances, edges, angle). Stage-1 YOLOv8m (25.86M params in yolo_best.pt; thesis PDF erratum prints YOLOv8n) detects and crops 6,408 normalized 128×128 patches across 573 source images so Stage 2 can score local anomalies cleanly.',
          },
          {
            question: 'What did the strict 5-fold evaluation show on FTI_Zer0P?',
            answer:
              'Under 5-fold stratified image-level cross-validation across the 573 source-image groups, the YOLO+CDM baseline reached 0.8673 ± 0.0230 AUROC (0.8094 ± 0.0151 accuracy, K=100), with Dots at 0.9557 ± 0.0353 and Distance 6 at 0.9362 ± 0.0666.',
          },
          {
            question: 'What mattered most?',
            answer:
              'Source-image fold grouping to avoid crop leakage, per-feature evaluation, and reproducible Hydra + PyTorch Lightning runs mattered far more than architecture tuning.',
          },
        ],
        content: `
## This Was Not a Tutorial Project

Most YOLO posts stop at "train on a large dataset and report mAP." Industrial quality control has harder constraints: 573 source images, asymmetric class balance, heterogeneous geometries, and zero tolerance for fold leakage.

## Stage-1 Detection & Cropping with YOLOv8m

In the **InkjetOOD** two-stage pipeline, **YOLOv8m** acts explicitly as a **Stage-1 feature detector and cropper** (` + '`640×640`' + ` YOLO input over ` + '`1920×1080`' + ` print frames). *(Erratum note: the thesis text identifies the detector as YOLOv8n, whereas the released trained checkpoint ` + '`yolo_best.pt`' + ` is ` + '`YOLOv8m`' + ` with 25.86M parameters verified from ` + '`train_args`' + `.)*

Each detected print region (8 feature classes: ` + '`angle`' + `, ` + '`dist1`' + `, ` + '`dist6`' + `, ` + '`dots`' + `, and ` + '`edge1–4`' + `) is cropped and resized via bilinear interpolation to **128×128 RGB**. Across the 573 processed source-image groups on **FTI_Zer0P**, that yields **6,408 retained feature crops** for Stage-2 generative classification.

## Data Discipline Over Tricks

When one frame produces ~11 feature crops on average, random crop-level train/validation splits leak near-identical background context across folds and inflate metrics. Grouping strictly by **source image (` + '`573`' + ` groups)** kept every crop from a given physical print inside a single fold, and resizing crops cleanly to ` + '`128×128`' + ` without synthetic crop augmentation preserved authentic defect textures.

## Reproducible Pipeline Setup

\`\`\`python
pipeline = {
    "stage1_detector": "YOLOv8m (yolo_best.pt, 25.86M params, 640x640 input)",
    "stage2_crop_size": "128x128 RGB (6,408 crops / 573 source groups)",
    "stage2_classifier": "Multi-head AdaGN Diffusion UNet (NoisePredictorV3)",
    "cv_protocol": "5-fold image-level stratified CV, K=100 trials",
}
\`\`\`

## Evaluation That Meant Something

Evaluated on public **FTI_Zer0P** under 5-fold image-level CV (` + '`λ = 0.0`' + `), the two-stage baseline achieved **0.8673 ± 0.0230 AUROC** (` + '`0.8094 ± 0.0151`' + ` accuracy). Per-feature AUROC told the real engineering story: dense local patterns like **Dots (0.9557 ± 0.0353)** and **Distance 6 (0.9362 ± 0.0666)** scored reliably, whereas sparse or imbalanced classes like **Angle (9.67:1 GOOD:BAD, 0.8166 ± 0.1381)** and **Edge 3 (0.7441 ± 0.0757)** carried high cross-fold spread.

## What Actually Moved the Needle

- decoupling Stage-1 localization (` + '`YOLOv8m`' + `) from Stage-2 anomaly scoring on ` + '`128×128`' + ` crops
- enforcing strict image-level grouping across all ` + '`573`' + ` source images
- reporting per-feature AUROC and cross-fold standard deviations instead of cherry-picked runs
- publishing reproducible Hydra configs, checkpoints, and documented errata openly
        `,
      },
      de: {
        title: 'YOLOv8m für industrielle Qualitätskontrolle: Stufe-1-Detektion & saubere Splits',
        excerpt:
          'Engineering-Notizen zum Einsatz von YOLOv8m als Stufe-1-Detektor für 6.408 128×128-Crops über 573 Quellbild-Gruppen auf FTI_Zer0P — und warum bildbasierte 5-fach-CV mehr zählte als Architektur-Tuning.',
        tags: ['Computer Vision', 'YOLOv8', 'Industrielle KI', 'PyTorch', 'Production ML'],
        readingTime: '10 Min. Lesezeit',
        faq: [
          {
            question: 'Warum YOLOv8m als Stufe-1-Merkmalsdetektor und Cropper einsetzen?',
            answer:
              'Industrielle Inkjet-Aufnahmen (1920×1080) enthalten 8 lokale Merkmalstypen (Punkte, Abstände, Kanten, Winkel). Stufe 1 mit YOLOv8m (25,86 Mio. Parameter in yolo_best.pt; Thesis-PDF-Erratum nennt YOLOv8n) erkennt und schneidet 6.408 normierte 128×128-Crops aus 573 Quellbildern für die nachgelagerte Anomaliebewertung.',
          },
          {
            question: 'Was zeigte die strenge 5-fache Kreuzvalidierung auf FTI_Zer0P?',
            answer:
              'Unter 5-facher stratifizierter bildbasierter CV über 573 Quellbild-Gruppen erreichte die YOLO+CDM-Baseline 0.8673 ± 0.0230 AUROC (0.8094 ± 0.0151 Genauigkeit, K=100), mit Dots bei 0.9557 ± 0.0353 und Distance 6 bei 0.9362 ± 0.0666.',
          },
          {
            question: 'Was war am wichtigsten?',
            answer:
              'Gruppierung der Folds auf Quellbildebene zur Vermeidung von Data Leakage, Auswertung pro Merkmalstyp und reproduzierbare Hydra-/PyTorch-Lightning-Läufe waren wichtiger als Modell-Tuning.',
          },
        ],
        content: `
## Kein Tutorial-Projekt

Die meisten YOLO-Beiträge enden bei "auf großem Datensatz trainieren und mAP berichten". Industrielle Qualitätskontrolle bedeutet in der Praxis: 573 Quellbilder, unausgewogene Klassen, heterogene Geometrien und null Toleranz für Data Leakage zwischen Folds.

## Stufe-1-Detektion und Zuschneiden mit YOLOv8m

In der zweistufigen **InkjetOOD**-Pipeline arbeitet **YOLOv8m** gezielt als **Stufe-1-Merkmalsdetektor und Cropper** (` + '`640×640`' + `-Eingang auf ` + '`1920×1080`' + `-Druckbildern). *(Erratum-Hinweis: der Text der Arbeit bezeichnet den Detektor als YOLOv8n, das trainierte Gewicht ` + '`yolo_best.pt`' + ` ist jedoch laut ` + '`train_args`' + ` YOLOv8m mit 25,86 Mio. Parametern.)*

Jede erkannte Druckregion (8 Klassen: ` + '`angle`' + `, ` + '`dist1`' + `, ` + '`dist6`' + `, ` + '`dots`' + `, ` + '`edge1–4`' + `) wird ausgeschnitten und bilinear auf **128×128 RGB** skaliert. Über die 573 verarbeiteten Quellbild-Gruppen von **FTI_Zer0P** entstehen so **6.408 Merkmals-Crops** für die zweite Stufe.

## Datendisziplin statt Tricks

Wenn ein Bild im Schnitt rund 11 Crops liefert, verursacht ein zufälliges Splitting auf Crop-Ebene sofort Leakage zwischen Training und Validierung. Durch strikte Gruppierung nach **Quellbild (` + '`573`' + ` Gruppen)** blieben alle Ausschnitte derselben Aufnahme im selben Fold, während die direkte Skalierung auf ` + '`128×128`' + ` ohne synthetische Crop-Augmentierung die reale Oberflächentextur bewahrte.

## Reproduzierbares Setup

\`\`\`python
pipeline = {
    "stage1_detector": "YOLOv8m (yolo_best.pt, 25.86M params, 640x640 input)",
    "stage2_crop_size": "128x128 RGB (6,408 crops / 573 source groups)",
    "stage2_classifier": "Multi-head AdaGN Diffusion UNet (NoisePredictorV3)",
    "cv_protocol": "5-fold image-level stratified CV, K=100 trials",
}
\`\`\`

## Aussagekräftige Evaluation

Unter 5-facher bildbasierter Kreuzvalidierung auf dem öffentlichen **FTI_Zer0P**-Datensatz (` + '`λ = 0.0`' + `) erreichte die Baseline **0.8673 ± 0.0230 AUROC** (` + '`0.8094 ± 0.0151`' + ` Genauigkeit). Die Aufschlüsselung pro Merkmal zeigt das reale Bild: **Dots (0.9557 ± 0.0353)** und **Distance 6 (0.9362 ± 0.0666)** trennen sehr stabil, während stark unausgewogene oder dünne Klassen wie **Angle (9.67:1 GOOD:BAD, 0.8166 ± 0.1381)** und **Edge 3 (0.7441 ± 0.0757)** deutlich stärker streuen.

## Was wirklich den Unterschied gemacht hat

- Klare Trennung von Stufe-1-Lokalisierung (` + '`YOLOv8m`' + `) und Stufe-2-Anomaliebewertung auf ` + '`128×128`' + `-Crops
- Strikte Gruppierung nach den ` + '`573`' + ` Quellbildern statt Crop-Level-Splits
- Ehrliche Auswertung pro Merkmal samt Standardabweichung statt Einzelwerten
- Offene Hydra-Konfigurationen, Checkpoints und transparent dokumentierte Errata
        `,
      },
      fr: {
        title: 'YOLOv8m pour le contrôle qualité industriel : détection phase 1 et splits sans fuite',
        excerpt:
          "Notes d'ingénierie sur l'utilisation de YOLOv8m comme détecteur de phase 1 (6 408 crops 128×128 sur 573 groupes d'images FTI_Zer0P) et pourquoi la validation croisée par image source a compté plus que le tuning.",
        tags: ['Vision par ordinateur', 'YOLOv8', 'IA industrielle', 'PyTorch', 'Production ML'],
        readingTime: '10 min de lecture',
        faq: [
          {
            question: 'Pourquoi utiliser YOLOv8m comme détecteur et recadreur en phase 1 ?',
            answer:
              'Les images industrielles (1920×1080) contiennent 8 types de motifs locaux (points, distances, bords, angle). En phase 1, YOLOv8m (25,86 M paramètres dans yolo_best.pt ; erratum PDF : YOLOv8n) détecte et recadre 6 408 patchs 128×128 sur 573 images sources pour la phase 2 générative.',
          },
          {
            question: 'Qu’a montré la validation croisée en 5 plis sur FTI_Zer0P ?',
            answer:
              'En validation croisée stratifiée par image source sur 573 groupes, la baseline YOLO+CDM a atteint 0.8673 ± 0.0230 AUROC (0.8094 ± 0.0151 d’exactitude, K=100), avec Dots à 0.9557 ± 0.0353 et Distance 6 à 0.9362 ± 0.0666.',
          },
          {
            question: "Qu'est-ce qui a le plus compté ?",
            answer:
              'Le regroupement des plis par image source pour éviter les fuites, l’analyse par type de motif et des runs Hydra + PyTorch Lightning reproductibles ont compté plus que les ajustements d’architecture.',
          },
        ],
        content: `
## Ce n'était pas un projet tutoriel

La plupart des articles YOLO s'arrêtent à « entraîner sur un grand dataset et afficher le mAP ». En contrôle qualité industriel, les contraintes sont tout autres : 573 images sources, fort déséquilibre de classes, géométries variées et aucune tolérance aux fuites de données.

## Détection et recadrage en phase 1 avec YOLOv8m

Dans la pipeline en deux étapes **InkjetOOD**, **YOLOv8m** sert explicitement de **détecteur et recadreur de phase 1** (entrée ` + '`640×640`' + ` sur images ` + '`1920×1080`' + `). *(Erratum : le mémoire désigne le détecteur comme YOLOv8n, alors que le checkpoint publié ` + '`yolo_best.pt`' + ` est ` + '`YOLOv8m`' + ` à 25,86 M paramètres selon ` + '`train_args`' + `.)*

Chaque motif détecté (8 catégories : ` + '`angle`' + `, ` + '`dist1`' + `, ` + '`dist6`' + `, ` + '`dots`' + `, ` + '`edge1–4`' + `) est recadré et redimensionné par interpolation bilinéaire en **128×128 RGB**. Sur les 573 groupes d'images de **FTI_Zer0P**, cela produit **6 408 crops de motifs** pour le classificateur génératif de phase 2.

## Discipline sur les données

Puisqu'une image fournit en moyenne ~11 crops, un découpage aléatoire par crop introduirait une fuite directe entre apprentissage et validation. Regrouper strictement par **image source (` + '`573`' + ` groupes)** garantit qu'aucune impression ne traverse deux plis, et redimensionner sans augmentation synthétique préserve les textures réelles des défauts.

## Configuration reproductible

\`\`\`python
pipeline = {
    "stage1_detector": "YOLOv8m (yolo_best.pt, 25.86M params, 640x640 input)",
    "stage2_crop_size": "128x128 RGB (6,408 crops / 573 source groups)",
    "stage2_classifier": "Multi-head AdaGN Diffusion UNet (NoisePredictorV3)",
    "cv_protocol": "5-fold image-level stratified CV, K=100 trials",
}
\`\`\`

## Une évaluation révélatrice

Évaluée sur **FTI_Zer0P** en validation croisée par image à 5 plis (` + '`λ = 0.0`' + `), la baseline atteint **0.8673 ± 0.0230 AUROC** (` + '`0.8094 ± 0.0151`' + ` d'exactitude). Le détail par motif montre la réalité terrain : **Dots (0.9557 ± 0.0353)** et **Distance 6 (0.9362 ± 0.0666)** se séparent nettement, tandis que les classes rares ou déséquilibrées comme **Angle (9.67:1 GOOD:BAD, 0.8166 ± 0.1381)** et **Edge 3 (0.7441 ± 0.0757)** présentent une dispersion plus élevée.

## Ce qui a vraiment fait la différence

- découpler la localisation phase 1 (` + '`YOLOv8m`' + `) de l'évaluation d'anomalie phase 2 sur crops ` + '`128×128`' + `
- imposer une séparation stricte par image source sur les ` + '`573`' + ` groupes
- rapporter l'AUROC et l'écart-type par motif plutôt qu'un score isolé
- publier configurations Hydra, poids et errata de façon transparente
        `,
      },
      es: {
        title: 'YOLOv8m para control de calidad industrial: detección en etapa 1 y splits sin fugas',
        excerpt:
          'Notas de ingeniería sobre YOLOv8m como detector de etapa 1 (6.408 recortes 128×128 en 573 grupos de FTI_Zer0P) y por qué la validación cruzada a nivel de imagen importó más que ajustar la arquitectura.',
        tags: ['Visión por computador', 'YOLOv8', 'IA industrial', 'PyTorch', 'Production ML'],
        readingTime: '10 min de lectura',
        faq: [
          {
            question: '¿Por qué usar YOLOv8m como detector y recortador en la etapa 1?',
            answer:
              'Los fotogramas industriales (1920×1080) contienen 8 tipos de rasgos locales (puntos, distancias, bordes, ángulo). En la etapa 1, YOLOv8m (25,86 M parámetros en yolo_best.pt; errata del PDF: YOLOv8n) detecta y recorta 6.408 parches de 128×128 desde 573 imágenes fuente para la etapa 2 generativa.',
          },
          {
            question: '¿Qué mostró la evaluación de 5 folds en FTI_Zer0P?',
            answer:
              'Bajo validación cruzada estratificada de 5 folds a nivel de imagen (573 grupos), la base YOLO+CDM alcanzó 0.8673 ± 0.0230 AUROC (0.8094 ± 0.0151 de exactitud, K=100), con Dots en 0.9557 ± 0.0353 y Distance 6 en 0.9362 ± 0.0666.',
          },
          {
            question: '¿Qué fue lo más importante?',
            answer:
              'Agrupar los folds por imagen fuente para evitar fugas, analizar cada rasgo por separado y mantener ejecuciones reproducibles con Hydra y PyTorch Lightning.',
          },
        ],
        content: `
## Esto no fue un proyecto tutorial

La mayoría de los posts sobre YOLO terminan en «entrenar en un gran dataset y reportar mAP». En control de calidad industrial las condiciones son distintas: 573 imágenes fuente, fuerte desbalanceo, geometrías heterogéneas y cero tolerancia a fugas entre folds.

## Detección y recorte en etapa 1 con YOLOv8m

En la pipeline de dos etapas **InkjetOOD**, **YOLOv8m** funciona explícitamente como **detector y recortador de etapa 1** (entrada ` + '`640×640`' + ` sobre capturas ` + '`1920×1080`' + `). *(Nota de errata: la tesis identifica el detector como YOLOv8n, pero el checkpoint publicado ` + '`yolo_best.pt`' + ` es ` + '`YOLOv8m`' + ` con 25,86 M parámetros verificados en ` + '`train_args`' + `.)*

Cada región detectada (8 tipos: ` + '`angle`' + `, ` + '`dist1`' + `, ` + '`dist6`' + `, ` + '`dots`' + `, ` + '`edge1–4`' + `) se recorta y redimensiona por interpolación bilineal a **128×128 RGB**. En los 573 grupos de imágenes fuente de **FTI_Zer0P**, eso produce **6.408 recortes** para el clasificador generativo de etapa 2.

## Disciplina de datos antes que trucos

Cuando una imagen genera ~11 recortes de media, dividir aleatoriamente por recorte filtra contexto entre entrenamiento y validación. Agrupar estrictamente por **imagen fuente (` + '`573`' + ` grupos)** mantiene toda la pieza en un único fold, y escalar limpiamente a ` + '`128×128`' + ` sin aumentación sintética conserva la textura real de cada defecto.

## Configuración reproducible

\`\`\`python
pipeline = {
    "stage1_detector": "YOLOv8m (yolo_best.pt, 25.86M params, 640x640 input)",
    "stage2_crop_size": "128x128 RGB (6,408 crops / 573 source groups)",
    "stage2_classifier": "Multi-head AdaGN Diffusion UNet (NoisePredictorV3)",
    "cv_protocol": "5-fold image-level stratified CV, K=100 trials",
}
\`\`\`

## Evaluación con significado real

Evaluado en **FTI_Zer0P** con 5-fold CV a nivel de imagen (` + '`λ = 0.0`' + `), la línea base obtuvo **0.8673 ± 0.0230 AUROC** (` + '`0.8094 ± 0.0151`' + ` de exactitud). El desglose por rasgo cuenta la historia real: **Dots (0.9557 ± 0.0353)** y **Distance 6 (0.9362 ± 0.0666)** muestran alta separación, mientras que rasgos escasos o desbalanceados como **Angle (9.67:1 GOOD:BAD, 0.8166 ± 0.1381)** y **Edge 3 (0.7441 ± 0.0757)** presentan mayor dispersión.

## Qué movió la aguja de verdad

- desacoplar la localización en etapa 1 (` + '`YOLOv8m`' + `) de la puntuación de anomalía en etapa 2 sobre recortes ` + '`128×128`' + `
- exigir agrupación estricta por las ` + '`573`' + ` imágenes fuente
- reportar AUROC y desviación entre folds por cada tipo de rasgo
- publicar configuraciones Hydra, pesos y erratas con total transparencia
        `,
      },
      ar: {
        title: 'YOLOv8m لمراقبة الجودة الصناعية: كشف المرحلة الأولى وتقسيم البيانات بلا تسرب',
        excerpt:
          'ملاحظات هندسية حول استخدام YOLOv8m ككاشف للمرحلة الأولى (6,408 قصاصة 128×128 عبر 573 مجموعة صور في FTI_Zer0P)، ولماذا كان التحقق التقاطعي على مستوى الصورة أهم من تعديل البنية.',
        tags: ['الرؤية الحاسوبية', 'YOLOv8', 'الذكاء الاصطناعي الصناعي', 'PyTorch', 'Production ML'],
        readingTime: '10 دقائق قراءة',
        faq: [
          {
            question: 'لماذا استُخدم YOLOv8m ككاشف ومقتطع في المرحلة الأولى؟',
            answer:
              'تحوي إطارات الطباعة الصناعية (1920×1080) 8 أنواع ميزات محلية (نقاط، مسافات، حواف، زاوية). يكتشف YOLOv8m في المرحلة الأولى (25.86 مليون معامل في yolo_best.pt؛ ورد سهواً YOLOv8n في نص PDF الرسالة) هذه المناطق ويقتطع 6,408 قصاصات 128×128 عبر 573 صورة أصلية للمرحلة الثانية.',
          },
          {
            question: 'ماذا أظهر التقييم الخماسي الصارم على FTI_Zer0P؟',
            answer:
              'بتحقق تقاطعي طبقي من 5 طيات على مستوى الصورة عبر 573 مجموعة، حقق خط الأساس YOLO+CDM مقياس 0.8673 ± 0.0230 AUROC (ودقة 0.8094 ± 0.0151، عند K=100)، مع 0.9557 ± 0.0353 لـ Dots و0.9362 ± 0.0666 لـ Distance 6.',
          },
          {
            question: 'ما العامل الأهم فعلاً؟',
            answer:
              'تجميع الطيات حسب الصورة الأصلية لمنع التسرب، وتقييم كل نوع ميزة على حدة، وتشغيلات Hydra وPyTorch Lightning القابلة لإعادة الإنتاج.',
          },
        ],
        content: `
## هذا لم يكن مشروعاً تعليمياً عادياً

معظم مقالات YOLO تتوقف عند "درّب على بيانات كبيرة واذكر mAP". أما ضبط الجودة الصناعي فيفرض قيوداً مختلفة: 573 صورة أصلية فقط، وعدم توازن بين الفئات، وأشكال هندسية متباينة، وصفر تسامح مع تسرب البيانات بين الطيات.

## الكشف والاقتصاص في المرحلة الأولى باستخدام YOLOv8m

في خط **InkjetOOD** ذي المرحلتين، يعمل **YOLOv8m** صراحةً كـ **كاشف ومقتطع للمرحلة الأولى** (مدخل ` + '`640×640`' + ` على إطارات ` + '`1920×1080`' + `). *(ملاحظة تصويب: يصف نص الرسالة الكاشف بأنه YOLOv8n، بينما نقطة التحقق المنشورة ` + '`yolo_best.pt`' + ` هي ` + '`YOLOv8m`' + ` بـ 25.86 مليون معامل وفق ` + '`train_args`' + `.)*

تُقتطع كل منطقة ميزة مكتشفة (8 فئات: ` + '`angle`' + `، ` + '`dist1`' + `، ` + '`dist6`' + `، ` + '`dots`' + `، ` + '`edge1–4`' + `) ويُعاد تحجيمها ثنائياً إلى **128×128 RGB**. وعبر 573 مجموعة صور أصلية في **FTI_Zer0P** ينتج عن ذلك **6,408 قصاصات** لمصنف المرحلة الثانية التوليدي.

## انضباط البيانات قبل الحيل

عندما تنتج الصورة الواحدة نحو 11 قصاصة في المتوسط، فإن التقسيم العشوائي على مستوى القصاصة يسرّب سياق اللقطة نفسها بين التدريب والتحقق. التجميع الصارم حسب **الصورة الأصلية (` + '`573`' + ` مجموعة)** يحفظ كل قصاصات اللقطة في طية واحدة، كما يحفظ التحجيم المباشر إلى ` + '`128×128`' + ` دون توليد اصطناعي نسيجَ العيب الحقيقي.

## إعداد قابل لإعادة الإنتاج

\`\`\`python
pipeline = {
    "stage1_detector": "YOLOv8m (yolo_best.pt, 25.86M params, 640x640 input)",
    "stage2_crop_size": "128x128 RGB (6,408 crops / 573 source groups)",
    "stage2_classifier": "Multi-head AdaGN Diffusion UNet (NoisePredictorV3)",
    "cv_protocol": "5-fold image-level stratified CV, K=100 trials",
}
\`\`\`

## تقييم ذو معنى فعلي

على معيار **FTI_Zer0P** العام بتحقق تقاطعي من 5 طيات على مستوى الصورة (` + '`λ = 0.0`' + `)، بلغ خط الأساس **0.8673 ± 0.0230 AUROC** (` + '`0.8094 ± 0.0151`' + ` دقة). وتوضح نتائج كل ميزة الصورة الكاملة: حققت **Dots (0.9557 ± 0.0353)** و**Distance 6 (0.9362 ± 0.0666)** فصلاً قوياً، بينما سجلت الفئات الأقل وفرة مثل **Angle (9.67:1 سليم:معيب، 0.8166 ± 0.1381)** و**Edge 3 (0.7441 ± 0.0757)** تبايناً أكبر عبر الطيات.

## ما الذي أحدث الفرق فعلاً

- فصل تحديد المواضع في المرحلة الأولى (` + '`YOLOv8m`' + `) عن تقييم الشذوذ في المرحلة الثانية على قصاصات ` + '`128×128`' + `
- فرض التقسيم الصارم على مستوى الصور الـ ` + '`573`' + `
- الإبلاغ عن AUROC والانحراف المعياري لكل ميزة بدلاً من نتائج منتقاة
- نشر إعدادات Hydra والأوزان والتصويبات بشفافية كاملة
        `,
      },
    },
  },
]

function localizePost(post: BlogPost, lang: Language = 'en'): LocalizedBlogPost {
  const translation = post.translations[lang] ?? post.translations.en
  return {
    slug: post.slug,
    date: post.date,
    ogImage: post.ogImage,
    lastModified: post.lastModified,
    citation: post.citation,
    title: translation.title,
    excerpt: translation.excerpt,
    tags: translation.tags,
    content: translation.content,
    readingTime: translation.readingTime,
    faq: translation.faq,
  }
}

export function getRawBlogPosts(): BlogPost[] {
  return [...blogPosts].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
}

export function getRawBlogPost(slug: string): BlogPost | undefined {
  return blogPosts.find((post) => post.slug === slug)
}

export function getBlogPost(slug: string, lang: Language = 'en'): LocalizedBlogPost | undefined {
  const post = getRawBlogPost(slug)
  return post ? localizePost(post, lang) : undefined
}

export function getAllBlogPosts(lang: Language = 'en'): LocalizedBlogPost[] {
  return getRawBlogPosts().map((post) => localizePost(post, lang))
}
