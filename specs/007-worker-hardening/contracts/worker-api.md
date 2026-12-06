# Contract: Chat Worker API

The Worker serves one URL (the site's `NEXT_PUBLIC_CHAT_PROXY_URL`). Operational notes, settings and deploy steps live
in `worker/README.md`.

## Methods

| Method | Allowed origin | Other origin |
|---|---|---|
| `OPTIONS` | `204` with CORS headers (unchanged; the site-health canary checks it) | `403 origin_not_allowed` |
| `POST` | Handled as below. | `403 origin_not_allowed` |
| anything else | `405 invalid_request` | `403 origin_not_allowed` |

The allowed origins are `https://ahmed-3m.github.io`, plus `http://localhost:3000` when `ALLOW_LOCALHOST` is `true`.
These are unchanged.

## Order of checks for `POST`

1. Origin.
2. Per-client limit: 8 a minute per IPv4 address or IPv6 /64.
3. Body: at most 64,000 bytes; valid JSON.
4. v2 validation.
5. Stop switch.
6. Provider key present.
7. Budget for the provider.
8. Prompt composition and the upstream call, with deadlines.

The first failing step answers. Steps 1 to 6 never reach a provider or the budget.

## Request (v2)

```json
{
  "version": 2,
  "turns": [
    { "role": "user", "content": "What did Ahmed's thesis find?" }
  ],
  "lane": "fast",
  "provider": "zai",
  "lang": "en",
  "section": "research",
  "pathname": "/research",
  "entryIds": ["diffusion-headline", "diffusion-benchmarks"],
  "stream": true
}
```

| Field | Required | Values |
|---|---|---|
| `version` | yes | `2` |
| `turns` | yes | 1 to 16 turns. Roles `user` or `assistant` only. The last turn is `user`. User turns ≤ 2,000 characters, assistant turns ≤ 8,000. |
| `lane` | yes | `fast` or `deep` |
| `provider` | yes | `zai` or `groq` |
| `lang` | no | `en`, `de`, `fr`, `es`, `ar`. Anything else is treated as `en`. |
| `section` | no | A section listed in the prompt file. Anything else is treated as `hero`. |
| `pathname` | no | A path listed in the prompt file. Anything else is treated as `/`. |
| `entryIds` | no | Up to 4 strings. Unknown IDs are dropped. If none remain, the section's defaults are used. |
| `stream` | no | Boolean, default `true`. |

The Worker ignores all other fields, including `model`, `max_tokens`, `temperature` and `reasoning_effort`. Any body
without `"version": 2` (including legacy v1 `{ model, messages }` payloads retired in PR 5) gets `400 invalid_request`
with scope `proxy`.

## What the Worker sends upstream

```json
{
  "model": "<from the lane and provider settings>",
  "messages": [{ "role": "system", "content": "<composed prompt>" }, "...the turns..."],
  "max_tokens": "<the lane's setting: 900 for fast, 1600 for deep>",
  "temperature": 0.3,
  "stream": "<the request's stream value, true by default>",
  "reasoning_effort": "low"
}
```

`reasoning_effort` is sent to Z.ai only. The endpoints and the authorization header are unchanged.

## Success

- **Stream:** `200`, `Content-Type: text/event-stream`. The provider's events pass through unchanged, except:
  - an event carrying an `error` is replaced by one standard error event, and the stream ends;
  - a stream that passes the total deadline ends with an `upstream_timeout` error event.
- **Not streamed:** `200`, the provider's JSON body when it has a `choices` array. Any other body is
  `502 upstream_error`.

Every response has `X-Request-Id` and the CORS headers for the allowed origin.

## Errors

The body is always:

```json
{
  "error": { "code": "rate_limited", "message": "Rate limit exceeded. Please try again later." },
  "scope": "proxy",
  "retryAfter": 60,
  "requestId": "6f1c…"
}
```

The same object, after `data: `, is the standard error event inside a stream.

| Code | Status | Scope | When | Message | `retryAfter` / `Retry-After` |
|---|---|---|---|---|---|
| `invalid_request` | 400, 405 or 413 | `proxy` | Bad JSON, bad shape, over a cap, wrong method, missing/unsupported `version` | `Invalid request.` | — |
| `origin_not_allowed` | 403 | `proxy` | Origin not allowed | `Origin not allowed.` | — |
| `rate_limited` | 429 | `proxy` | Per-client limit | `Rate limit exceeded. Please try again later.` | 60 |
| `budget_exhausted` | 503 | `zai` or `groq` | That provider's 5-hour or daily cap is reached | `This model is unavailable right now.` | Seconds until the full window ends |
| `unavailable` | 503 | `worker` | Stop switch on, budget store failed, rate limiter missing | `Models are unavailable right now.` | — |
| `unavailable` | 503 | `zai` or `groq` | That provider's key is not set | `This model is unavailable right now.` | — |
| `upstream_error` | 502 | `zai` or `groq` | Provider status ≥ 400, unreadable body, or an error event | `The model could not answer.` | — |
| `upstream_timeout` | 504 | `zai` or `groq` | No first byte 18 s after the Worker received the request, or the stream ran past 58 s from then | `The model took too long to answer.` | — |

The `503` status for the budget and the stop switch was approved by the owner on 2026-11-28 (plan.md, decision 3).

**Never in a response:** a provider's error body, a secret or setting name, or the composed prompt. No error or
header the Worker writes names a model. A successful reply passes through as the provider sent it, so its events or
JSON body keep the provider's own `model` field.

## How the site reads these

- `rate_limited` (`429`, scope `proxy`): `isProxyRateLimitPayload` is true. The site shows the rate-limit message with
  `retryAfter` (`rateLimitedRetry`) and does not try Groq.
- `budget_exhausted`, `unavailable` with a provider scope (`zai` or `groq`), `upstream_error`, or `upstream_timeout`:
  the site asks Z.ai first and Groq second, so on a Z.ai error it tries Groq; when Groq also fails (or is the failing
  provider), the site falls back to a prepared answer with `fallbackNotice`, or shows `limitedAnswers` when none
  matches.
- `unavailable` with scope `worker` (stop switch, budget store failure, missing rate limiter): skips Groq and goes
  straight to prepared answers with `fallbackNotice` (or `limitedAnswers` when none matches).
- Other errors (`invalid_request`, `origin_not_allowed`, or uncoded/network errors): Z.ai falls back to Groq, then to a
  prepared answer when one matches, and otherwise `genericError`.
- An error event after a stream has already sent text: the site keeps the text it has, marks the reply incomplete, and
  does not try Groq or a prepared answer.
- `error.code`, `error.message`, `scope` and `retryAfter` are read by `throwProviderError` and `readChatResponse` in
  `src/lib/genie/providers.ts`; `requestModelReply` and `chatErrorMessage` in `src/lib/genie/reply.ts` route by code.
