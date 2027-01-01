import { PAGE_HTML } from './page'

// Public constants — listmonk public subscription API (no secrets; Гейт №0: CORS
// отсутствует у listmonk, поэтому воркер обязан проксировать подписку).
const LISTMONK_URL = 'https://mail.mamaev.coach/api/public/subscription'
// RU/EN маршрутизация: два публичных списка listmonk — кампании идут на языке юзера.
const LIST_UUID_RU = 'cf27c05a-a3e2-4ba4-94b8-17a485b8ea95'
const LIST_UUID_EN = '9c837884-ddcb-44be-8df6-db98d589b3f7'
// Public subscribe is interactive, but upstream is best-effort for this proxy; keep it bounded.
const LISTMONK_TIMEOUT_MS = 15_000

// BIMI: the academy favicon's orbit mark in the square SVG Tiny PS profile.
const BIMI_LOGO_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" version="1.2" baseProfile="tiny-ps" ' +
  'viewBox="0 0 512 512" width="512" height="512">' +
  '<title>Synergema Authentica Starseed Holon Academy</title>' +
  '<rect width="512" height="512" rx="96" fill="#161A3F"/>' +
  '<circle cx="256" cy="256" r="152" fill="none" stroke="#CFD3FF" stroke-width="16"/>' +
  '<circle cx="376" cy="160" r="40" fill="#FFD66B"/>' +
  '</svg>'

// Блог-форма на mamaev.coach ходит на этот же эндпоинт кросс-доменно.
const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': 'https://mamaev.coach',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
}

function json(body: unknown, status = 200, headers?: Record<string, string>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...headers },
  })
}

type Env = { CIRCLE_LIST_UUID_EN?: string; CIRCLE_LIST_UUID_RU?: string }
type SubscribeBody = { email?: unknown; website?: unknown; lang?: unknown }

// Fail-closed к RU: всё, что не строго "en" (мусор, отсутствие, "EN") → RU-список.
function resolveListUuid(lang: unknown): string {
  return lang === 'en' ? LIST_UUID_EN : LIST_UUID_RU
}

type SubscribeOutcome = 'ok' | 'already' | 'honeypot' | 'invalid_email' | 'upstream_error'

// The caller picks the list; validation and Listmonk handling are shared.
async function subscribeCore(body: SubscribeBody, listUuid: string): Promise<SubscribeOutcome> {
  // Honeypot: боты заполняют скрытое поле — молча съедаем без форварда.
  if (typeof body.website === 'string' && body.website.trim() !== '') {
    return 'honeypot'
  }

  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
  if (!email.includes('@') || email.length > 254) {
    return 'invalid_email'
  }

  let upstream: Response
  let upstreamText = ''
  try {
    upstream = await fetch(LISTMONK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, name: '', list_uuids: [listUuid] }),
      signal: AbortSignal.timeout(LISTMONK_TIMEOUT_MS),
    })
    upstreamText = await upstream.text()
  } catch {
    return 'upstream_error'
  }

  // listmonk отвечает 409/"already subscribed"-стилем на дубликат — для UX это успех.
  if (upstream.status === 409 || /already/i.test(upstreamText)) return 'already'
  if (upstream.ok) return 'ok'
  return 'upstream_error'
}

async function readSubscribeForm(request: Request): Promise<SubscribeBody> {
  try {
    const form = await request.formData()
    return { email: form.get('email'), website: form.get('website'), lang: form.get('lang') }
  } catch {
    return {}
  }
}

function subscribeJson(outcome: SubscribeOutcome, headers?: Record<string, string>): Response {
  switch (outcome) {
    case 'honeypot':
    case 'ok':
      return json({ ok: true }, 200, headers)
    case 'already':
      return json({ ok: true, already: true }, 200, headers)
    case 'invalid_email':
      return json({ ok: false, error: 'invalid_email' }, 400, headers)
    case 'upstream_error':
      return json({ ok: false, error: 'upstream_error' }, 502, headers)
  }
}

async function handleSubscribe(request: Request): Promise<Response> {
  const contentType = request.headers.get('Content-Type') || ''

  // Нативный no-JS фолбэк: браузерный form-encoded сабмит → 303-редирект на страницу,
  // статус в query-параметре ?subscribed=… (страница показывает сообщение).
  if (contentType.includes('application/x-www-form-urlencoded')) {
    const body = await readSubscribeForm(request)
    const outcome = await subscribeCore(body, resolveListUuid(body.lang))
    const param: Record<SubscribeOutcome, string> = {
      ok: '1',
      honeypot: '1', // бота не отличаем — тот же «успех»
      already: 'already',
      invalid_email: 'invalid',
      upstream_error: 'error',
    }
    return new Response(null, {
      status: 303,
      headers: { Location: `/?subscribed=${param[outcome]}` },
    })
  }

  // JSON-путь (fetch со страницы и блог-форма mamaev.coach).
  let body: SubscribeBody
  try {
    body = (await request.json()) as SubscribeBody
  } catch {
    return json({ ok: false, error: 'bad_json' }, 400, CORS_HEADERS)
  }
  const outcome = await subscribeCore(body, resolveListUuid(body.lang))
  return subscribeJson(outcome, CORS_HEADERS)
}

async function handleCircle(request: Request, env: Env, origin: string): Promise<Response> {
  const requestOrigin = request.headers.get('Origin')
  const fetchSite = request.headers.get('Sec-Fetch-Site')
  if ((requestOrigin !== null && requestOrigin !== origin) || fetchSite === 'cross-site' || fetchSite === 'same-site') {
    return json({ ok: false, error: 'forbidden_origin' }, 403)
  }

  const contentType = request.headers.get('Content-Type') || ''
  const isForm = contentType.includes('application/x-www-form-urlencoded') || contentType.includes('multipart/form-data')
  let body: SubscribeBody
  try {
    body = isForm ? await readSubscribeForm(request) : (await request.json() as SubscribeBody | null) ?? {}
  } catch {
    return json({ ok: false, error: 'bad_json' }, 400)
  }

  const isRussian = body.lang === 'ru'
  const listVar = isRussian ? 'CIRCLE_LIST_UUID_RU' : 'CIRCLE_LIST_UUID_EN'
  const listUuid = env[listVar]?.trim()
  if (!listUuid) {
    console.error(`/api/circle: missing ${listVar}`)
    return json({ ok: false, error: 'not_configured' }, 503)
  }

  const outcome = await subscribeCore(body, listUuid)
  if (!isForm) return subscribeJson(outcome)

  const param: Record<SubscribeOutcome, string> = {
    ok: 'ok',
    honeypot: 'ok',
    already: 'ok',
    invalid_email: 'invalid',
    upstream_error: 'error',
  }
  const page = isRussian ? '/ru/' : '/'
  return new Response(null, {
    status: 303,
    headers: { Location: `${page}?circle=${param[outcome]}#circle` },
  })
}

export default {
  async fetch(request: Request, env: Env, _ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url)
    const path = url.pathname

    if (request.method === 'OPTIONS' && path === '/api/subscribe') {
      return new Response(null, { status: 204, headers: CORS_HEADERS })
    }

    if (request.method === 'GET' && (path === '/' || path === '/index.html')) {
      return new Response(PAGE_HTML, {
        status: 200,
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'public, max-age=300',
          'Content-Security-Policy':
            "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; form-action 'self'; base-uri 'none'",
          'X-Content-Type-Options': 'nosniff',
          'Referrer-Policy': 'strict-origin-when-cross-origin',
        },
      })
    }

    if (request.method === 'POST' && path === '/api/subscribe') {
      return handleSubscribe(request)
    }

    if (request.method === 'POST' && path === '/api/circle') {
      return handleCircle(request, env, url.origin)
    }

    // BIMI-логотип (SVG Tiny PS) — ссылка из default._bimi.mail.synergify.com.
    if (request.method === 'GET' && path === '/bimi-logo.svg') {
      return new Response(BIMI_LOGO_SVG, {
        status: 200,
        headers: {
          'Content-Type': 'image/svg+xml',
          'Cache-Control': 'public, max-age=86400',
          'X-Content-Type-Options': 'nosniff',
        },
      })
    }

    return new Response('Not found', {
      status: 404,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    })
  },
}
