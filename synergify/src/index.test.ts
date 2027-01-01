import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import worker from './index'

const LISTMONK_URL = 'https://mail.mamaev.coach/api/public/subscription'
const LIST_UUID = 'cf27c05a-a3e2-4ba4-94b8-17a485b8ea95' // RU (default)
const LIST_UUID_EN = '9c837884-ddcb-44be-8df6-db98d589b3f7'

const env = {} as never
const ctx = { waitUntil: (_p: Promise<unknown>) => {} } as unknown as ExecutionContext

type FetchCall = { url: string; init?: RequestInit }
let fetchCalls: FetchCall[] = []

function stubListmonk(status: number, body: unknown = { data: true }) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: RequestInfo | URL, init?: RequestInit) => {
      fetchCalls.push({ url: String(url), init })
      return new Response(JSON.stringify(body), { status })
    }),
  )
}

beforeEach(() => {
  fetchCalls = []
  stubListmonk(200)
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

function subscribeReq(body: unknown, method = 'POST') {
  return new Request('https://synergify.com/api/subscribe', {
    method,
    body: method === 'POST' ? JSON.stringify(body) : undefined,
    headers: { 'Content-Type': 'application/json' },
  })
}

describe('GET /', () => {
  it('200 text/html with Synergify heading and a form', async () => {
    const res = await worker.fetch(new Request('https://synergify.com/'), env, ctx)
    expect(res.status).toBe(200)
    expect(res.headers.get('Content-Type')).toContain('text/html')
    const html = await res.text()
    expect(html).toContain('Synergify')
    expect(html).toContain('<form')
    // honeypot input present and named website
    expect(html).toContain('name="website"')
    // RU-центричная страница шлёт lang=ru (hidden input, читается и fetch-путём)
    expect(html).toContain('name="lang"')
    expect(html).toContain('value="ru"')
    // RU umbrella entries + subscription form
    expect(html).toContain('Точка Сборки')
    expect(html).toContain('ai.synergify.com')
    expect(html).toContain('academy.synergify.com')
    expect(html).toContain('Новости экосистемы')
  })
})

describe('POST /api/subscribe', () => {
  it('honeypot non-empty → 200 {ok:true} WITHOUT calling listmonk', async () => {
    const res = await worker.fetch(subscribeReq({ email: 'bot@spam.io', website: 'http://spam' }), env, ctx)
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ ok: true })
    expect(fetchCalls.length).toBe(0)
  })

  it('invalid email (no @) → 400 {ok:false}, no forward', async () => {
    const res = await worker.fetch(subscribeReq({ email: 'not-an-email' }), env, ctx)
    expect(res.status).toBe(400)
    const body = (await res.json()) as { ok: boolean }
    expect(body.ok).toBe(false)
    expect(fetchCalls.length).toBe(0)
  })

  it('non-JSON body → 400, no forward', async () => {
    const req = new Request('https://synergify.com/api/subscribe', { method: 'POST', body: 'garbage' })
    const res = await worker.fetch(req, env, ctx)
    expect(res.status).toBe(400)
    expect(fetchCalls.length).toBe(0)
  })

  it('valid email → forwards to listmonk with list_uuids, returns {ok:true} + CORS origin', async () => {
    const res = await worker.fetch(subscribeReq({ email: ' User@Example.COM ' }), env, ctx)
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ ok: true })
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe('https://mamaev.coach')

    expect(fetchCalls.length).toBe(1)
    expect(fetchCalls[0].url).toBe(LISTMONK_URL)
    expect(fetchCalls[0].init?.signal).toBeInstanceOf(AbortSignal)
    const forwarded = JSON.parse(String(fetchCalls[0].init?.body))
    expect(forwarded).toEqual({
      email: 'user@example.com',
      name: '',
      list_uuids: [LIST_UUID],
    })
  })

  it('lang="en" → forwards to the EN list uuid', async () => {
    const res = await worker.fetch(subscribeReq({ email: 'reader@example.com', lang: 'en' }), env, ctx)
    expect(res.status).toBe(200)
    expect(fetchCalls.length).toBe(1)
    const forwarded = JSON.parse(String(fetchCalls[0].init?.body))
    expect(forwarded.list_uuids).toEqual([LIST_UUID_EN])
  })

  it('lang missing → RU list uuid (default)', async () => {
    await worker.fetch(subscribeReq({ email: 'reader@example.com' }), env, ctx)
    const forwarded = JSON.parse(String(fetchCalls[0].init?.body))
    expect(forwarded.list_uuids).toEqual([LIST_UUID])
  })

  it('lang garbage ("EN", "de", 5) → fail-closed to RU list uuid', async () => {
    for (const lang of ['EN', 'de', 5]) {
      fetchCalls = []
      await worker.fetch(subscribeReq({ email: 'reader@example.com', lang }), env, ctx)
      expect(fetchCalls.length).toBe(1)
      const forwarded = JSON.parse(String(fetchCalls[0].init?.body))
      expect(forwarded.list_uuids).toEqual([LIST_UUID])
    }
  })

  it('listmonk 409 / already-subscribed → {ok:true, already:true}', async () => {
    stubListmonk(409, { message: 'already subscribed' })
    const res = await worker.fetch(subscribeReq({ email: 'dup@example.com' }), env, ctx)
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ ok: true, already: true })
  })

  it('listmonk 200 with "already" in body → {ok:true, already:true}', async () => {
    stubListmonk(200, { message: 'You are already subscribed to this list.' })
    const res = await worker.fetch(subscribeReq({ email: 'dup2@example.com' }), env, ctx)
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ ok: true, already: true })
  })

  it('listmonk 500 → 502 {ok:false}', async () => {
    stubListmonk(500, { message: 'boom' })
    const res = await worker.fetch(subscribeReq({ email: 'ok@example.com' }), env, ctx)
    expect(res.status).toBe(502)
    const body = (await res.json()) as { ok: boolean }
    expect(body.ok).toBe(false)
  })

  it('listmonk network error → 502 {ok:false}', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('network down') }))
    const res = await worker.fetch(subscribeReq({ email: 'ok@example.com' }), env, ctx)
    expect(res.status).toBe(502)
    const body = (await res.json()) as { ok: boolean }
    expect(body.ok).toBe(false)
  })

  it('listmonk timeout → 502 {ok:false}', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new DOMException('timed out', 'TimeoutError') }))
    const res = await worker.fetch(subscribeReq({ email: 'ok@example.com' }), env, ctx)
    expect(res.status).toBe(502)
  })
})

describe('POST /api/subscribe — native form-encoded fallback (no-JS)', () => {
  function formReq(fields: Record<string, string>) {
    return new Request('https://synergify.com/api/subscribe', {
      method: 'POST',
      body: new URLSearchParams(fields).toString(),
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    })
  }

  it('valid email → 303 to /?subscribed=1, forwards to listmonk', async () => {
    const res = await worker.fetch(formReq({ email: ' User@Example.COM ', website: '' }), env, ctx)
    expect(res.status).toBe(303)
    expect(res.headers.get('Location')).toBe('/?subscribed=1')
    expect(fetchCalls.length).toBe(1)
    expect(fetchCalls[0].url).toBe(LISTMONK_URL)
    const forwarded = JSON.parse(String(fetchCalls[0].init?.body))
    expect(forwarded).toEqual({ email: 'user@example.com', name: '', list_uuids: [LIST_UUID] })
  })

  it('form-encoded lang=en → forwards to the EN list uuid', async () => {
    const res = await worker.fetch(formReq({ email: 'reader@example.com', website: '', lang: 'en' }), env, ctx)
    expect(res.status).toBe(303)
    expect(fetchCalls.length).toBe(1)
    const forwarded = JSON.parse(String(fetchCalls[0].init?.body))
    expect(forwarded.list_uuids).toEqual([LIST_UUID_EN])
  })

  it('form-encoded without lang → RU list uuid (default)', async () => {
    await worker.fetch(formReq({ email: 'reader@example.com', website: '' }), env, ctx)
    const forwarded = JSON.parse(String(fetchCalls[0].init?.body))
    expect(forwarded.list_uuids).toEqual([LIST_UUID])
  })

  it('honeypot non-empty → 303 success WITHOUT calling listmonk', async () => {
    const res = await worker.fetch(formReq({ email: 'bot@spam.io', website: 'http://spam' }), env, ctx)
    expect(res.status).toBe(303)
    expect(res.headers.get('Location')).toBe('/?subscribed=1')
    expect(fetchCalls.length).toBe(0)
  })

  it('invalid email → 303 to /?subscribed=invalid, no forward', async () => {
    const res = await worker.fetch(formReq({ email: 'not-an-email' }), env, ctx)
    expect(res.status).toBe(303)
    expect(res.headers.get('Location')).toBe('/?subscribed=invalid')
    expect(fetchCalls.length).toBe(0)
  })

  it('listmonk 409 → 303 to /?subscribed=already', async () => {
    stubListmonk(409, { message: 'already subscribed' })
    const res = await worker.fetch(formReq({ email: 'dup@example.com' }), env, ctx)
    expect(res.status).toBe(303)
    expect(res.headers.get('Location')).toBe('/?subscribed=already')
  })

  it('listmonk 500 → 303 to /?subscribed=error', async () => {
    stubListmonk(500, { message: 'boom' })
    const res = await worker.fetch(formReq({ email: 'ok@example.com' }), env, ctx)
    expect(res.status).toBe(303)
    expect(res.headers.get('Location')).toBe('/?subscribed=error')
  })

  it('page script handles the subscribed query param statuses', async () => {
    const res = await worker.fetch(new Request('https://synergify.com/'), env, ctx)
    const html = await res.text()
    expect(html).toContain('subscribed')
  })
})

describe('OPTIONS /api/subscribe', () => {
  it('204 preflight with CORS headers', async () => {
    const res = await worker.fetch(subscribeReq(undefined, 'OPTIONS'), env, ctx)
    expect(res.status).toBe(204)
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe('https://mamaev.coach')
    expect(res.headers.get('Access-Control-Allow-Methods')).toContain('POST')
    expect(res.headers.get('Access-Control-Allow-Headers')).toContain('Content-Type')
  })
})

describe('POST /api/circle', () => {
  const circleUrl = 'https://synergify.com/api/circle'
  const circleEnv = {
    CIRCLE_LIST_UUID_EN: '11111111-1111-4111-8111-111111111111',
    CIRCLE_LIST_UUID_RU: '22222222-2222-4222-8222-222222222222',
  }

  function circleReq(body: unknown, origin = 'https://synergify.com') {
    return new Request(circleUrl, {
      method: 'POST',
      body: JSON.stringify(body),
      headers: { 'Content-Type': 'application/json', Origin: origin },
    })
  }

  it('a circle sign-up goes to the circle list of its language and to no other list', async () => {
    for (const lang of ['ru', 'en', 'RU', undefined]) {
      fetchCalls = []
      const res = await worker.fetch(circleReq({ email: ' User@Example.COM ', lang }), circleEnv, ctx)
      expect(res.status).toBe(200)
      expect(await res.json()).toEqual({ ok: true })
      expect(fetchCalls).toHaveLength(1)
      expect(fetchCalls[0].url).toBe(LISTMONK_URL)
      expect(fetchCalls[0].init?.signal).toBeInstanceOf(AbortSignal)
      expect(JSON.parse(String(fetchCalls[0].init?.body))).toEqual({
        email: 'user@example.com',
        name: '',
        list_uuids: [lang === 'ru' ? circleEnv.CIRCLE_LIST_UUID_RU : circleEnv.CIRCLE_LIST_UUID_EN],
      })
    }
  })

  it('a missing circle list is 503, not a silent success', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    const missingRu = { ...circleEnv, CIRCLE_LIST_UUID_RU: '' }
    const res = await worker.fetch(circleReq({ email: 'reader@example.com', lang: 'ru' }), missingRu, ctx)
    expect(res.status).toBe(503)
    expect(await res.json()).toEqual({ ok: false, error: 'not_configured' })
    expect(fetchCalls).toHaveLength(0)
    expect(log).toHaveBeenCalledOnce()
  })

  it('a circle form post returns to the page of its language', async () => {
    const cases = [
      { lang: 'en', email: 'reader@example.com', upstream: 200, location: '/?circle=ok#circle' },
      { lang: 'ru', email: 'reader@example.com', upstream: 409, location: '/ru/?circle=ok#circle' },
      { lang: 'ru', email: 'invalid', upstream: 200, location: '/ru/?circle=invalid#circle' },
      { lang: 'en', email: 'reader@example.com', upstream: 500, location: '/?circle=error#circle' },
    ]
    for (const { lang, email, upstream, location } of cases) {
      stubListmonk(upstream)
      const req = new Request(circleUrl, {
        method: 'POST',
        body: new URLSearchParams({ email, website: '', lang }),
        headers: { Origin: 'https://synergify.com' },
      })
      const res = await worker.fetch(req, circleEnv, ctx)
      expect(res.status).toBe(303)
      expect(res.headers.get('Location')).toBe(location)
    }
    expect(fetchCalls.map(({ init }) => JSON.parse(String(init?.body)).list_uuids)).toEqual([
      [circleEnv.CIRCLE_LIST_UUID_EN],
      [circleEnv.CIRCLE_LIST_UUID_RU],
      [circleEnv.CIRCLE_LIST_UUID_EN],
    ])
  })

  it('the circle endpoint sends no cross-origin permission', async () => {
    const form = new Request(circleUrl, {
      method: 'POST',
      body: new URLSearchParams({ email: 'reader@example.com' }),
      headers: { Origin: 'https://mamaev.coach' },
    })
    const preflight = new Request(circleUrl, {
      method: 'OPTIONS',
      headers: { Origin: 'https://mamaev.coach', 'Access-Control-Request-Method': 'POST' },
    })
    const sameOrigin = circleReq({ email: 'reader@example.com' })
    const responses = []
    for (const req of [form, preflight, sameOrigin]) {
      const res = await worker.fetch(req, circleEnv, ctx)
      expect(Array.from(res.headers.keys()).filter(name => name.startsWith('access-control-allow-'))).toEqual([])
      responses.push(res.status)
    }
    expect(responses).toEqual([403, 404, 200])
    expect(fetchCalls).toHaveLength(1)
  })

  it('circle JSON treats the honeypot and duplicate as success and rejects invalid email', async () => {
    const trap = await worker.fetch(circleReq({ email: 'invalid', website: 'bot' }), circleEnv, ctx)
    expect(trap.status).toBe(200)
    expect(await trap.json()).toEqual({ ok: true })
    const invalid = await worker.fetch(circleReq({ email: 'invalid' }), circleEnv, ctx)
    expect(invalid.status).toBe(400)
    expect(await invalid.json()).toEqual({ ok: false, error: 'invalid_email' })
    expect(fetchCalls).toHaveLength(0)

    stubListmonk(409)
    const duplicate = await worker.fetch(circleReq({ email: 'reader@example.com' }), circleEnv, ctx)
    expect(duplicate.status).toBe(200)
    expect(await duplicate.json()).toEqual({ ok: true, already: true })
  })
})

it('the mail logo is a square tiny-ps drawing with a title and no script', async () => {
  const res = await worker.fetch(new Request('https://synergify.com/bimi-logo.svg'), env, ctx)
  expect(res.status).toBe(200)
  expect(res.headers.get('Content-Type')).toBe('image/svg+xml')
  expect(res.headers.get('Cache-Control')).toBe('public, max-age=86400')
  expect(res.headers.get('X-Content-Type-Options')).toBe('nosniff')

  const svg = await res.text()
  expect(svg).toMatch(/^<svg\b[^>]*\bversion="1\.2"[^>]*\bbaseProfile="tiny-ps"/)
  expect(svg).toMatch(/\bviewBox="0 0 (\d+) \1"/)
  expect(svg).toMatch(/\bwidth="(\d+)"\s+height="\1"/)
  expect(svg).toContain('<title>Synergema Authentica Starseed Holon Academy</title>')
  expect(svg).toMatch(/<rect\b[^>]*\bfill="#161A3F"/)
  expect(svg).toMatch(/<circle\b[^>]*\bfill="none"[^>]*\bstroke="#[0-9a-f]{6}"/i)
  expect(svg.match(/<circle\b[^>]*\bfill="#FFD66B"/g)).toHaveLength(1)
  expect(svg).not.toMatch(/<script\b|\b(?:href|style|on\w+)\s*=|url\s*\(/i)
})

describe('fallback', () => {
  it('unknown path → 404', async () => {
    const res = await worker.fetch(new Request('https://synergify.com/nope'), env, ctx)
    expect(res.status).toBe(404)
  })

  it('GET /api/subscribe → 404 (POST-only route)', async () => {
    const res = await worker.fetch(new Request('https://synergify.com/api/subscribe'), env, ctx)
    expect(res.status).toBe(404)
  })
})
