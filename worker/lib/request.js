// Request format (spec 007, data-model.md "Chat request (v2)"). Only v2 is accepted;
// legacy v1 `{ messages }` payloads without `version: 2` get 400 `invalid_request`.

export const MAX_TURNS = 16
export const MAX_USER_CHARS = 2_000
export const MAX_ASSISTANT_CHARS = 8_000
export const MAX_ENTRY_IDS = 4

const LANES = new Set(['fast', 'deep'])
const PROVIDERS = new Set(['zai', 'groq'])
const ROLES = new Set(['user', 'assistant'])
const CAPS = { user: MAX_USER_CHARS, assistant: MAX_ASSISTANT_CHARS }

const INVALID = Object.freeze({ ok: false, code: 'invalid_request' })
const isObject = (value) => !!value && typeof value === 'object' && !Array.isArray(value)

/** Language, section, path and entry IDs, corrected against the file rather than rejected. */
function correctedContext(file, { lang, section, pathname, entryIds }) {
  const known = new Set(file.entries.map((entry) => entry.id))
  const ids = []
  for (const id of entryIds) if (known.has(id) && !ids.includes(id)) ids.push(id)
  return {
    lang: typeof lang === 'string' && Object.hasOwn(file.languages, lang) ? lang : 'en',
    section: typeof section === 'string' && file.sections.includes(section) ? section : 'hero',
    pathname: typeof pathname === 'string' && file.paths.includes(pathname) ? pathname : '/',
    entryIds: ids.slice(0, MAX_ENTRY_IDS),
  }
}

/**
 * A parsed JSON body → `{ ok: true, request, format: 'v2' }` or
 * `{ ok: false, code: 'invalid_request' }`. Only v2 is accepted.
 */
export function parseRequest(body, file) {
  if (!isObject(body)) return INVALID
  if (body.version !== 2 || !LANES.has(body.lane) || !PROVIDERS.has(body.provider)) return INVALID
  const { turns } = body
  if (!Array.isArray(turns) || turns.length < 1 || turns.length > MAX_TURNS) return INVALID
  for (const turn of turns) {
    if (!isObject(turn) || !ROLES.has(turn.role) || typeof turn.content !== 'string') return INVALID
    if (turn.content.length > CAPS[turn.role]) return INVALID
  }
  if (turns[turns.length - 1].role !== 'user') return INVALID
  const entryIds = body.entryIds ?? []
  if (!Array.isArray(entryIds) || entryIds.length > MAX_ENTRY_IDS || !entryIds.every((id) => typeof id === 'string')) {
    return INVALID
  }
  if (body.stream !== undefined && typeof body.stream !== 'boolean') return INVALID
  return {
    ok: true,
    format: 'v2',
    request: {
      version: 2,
      turns: turns.map(({ role, content }) => ({ role, content })),
      lane: body.lane,
      provider: body.provider,
      ...correctedContext(file, { lang: body.lang, section: body.section, pathname: body.pathname, entryIds }),
      stream: body.stream ?? true,
    },
  }
}
