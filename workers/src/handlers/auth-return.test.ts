// Вариант A (intake LMS#16): ссылка из письма ведёт на сайт курса, с которого просили вход,
// а сессия — одна на школу. Отдельный файл, чтобы не трогать сценарии auth.test.ts.
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { handleSendLink, handleLogout } from './auth'
import type { Env } from '../lib/types'
import { sendEmailSES } from '../lib/ses'

vi.mock('../lib/ses', () => ({ sendEmailSES: vi.fn() }))
const sesMock = vi.mocked(sendEmailSES)

beforeEach(() => {
  sesMock.mockReset()
  sesMock.mockResolvedValue({ ok: true, status: 200 })
})

function makeEnv(): Env {
  const DB = {
    prepare: () => ({
      bind: () => ({
        first: vi.fn().mockResolvedValue({ id: 'existing-user-id', language: 'ru' }),
        run: vi.fn().mockResolvedValue({ success: true }),
      }),
    }),
  } as unknown as D1Database
  return { DB, WORKER_JWT_SECRET: 'test-secret-32-characters-minimum!!' } as Env
}

const ctx = { waitUntil: (_p: Promise<unknown>) => {} } as unknown as ExecutionContext

function sendLink(host: string, body: Record<string, unknown>) {
  return new Request(`https://${host}/api/auth/send-link`, {
    method: 'POST',
    body: JSON.stringify(body),
    headers: { 'Content-Type': 'application/json' },
  })
}

const magicMail = () => sesMock.mock.calls.map(([, msg]) => msg).find((m) => m.subject === 'Ваша ссылка для входа')!

describe('magic link returns to the course site it was requested from', () => {
  it.each(['en', 'ru', 'en&redirect=bad', null, undefined])('carries only a supported locale (%s)', async locale => {
    const req = sendLink('synergify.com', { email: 'a@example.com', return_to: 'https://synergify.com/silence', locale })
    expect((await handleSendLink(req, makeEnv(), ctx)).status).toBe(200)
    const [, mail] = sesMock.mock.calls[0]
    expect(mail.subject).toBe(locale === 'en' ? 'Your sign-in link' : 'Ваша ссылка для входа')
    const url = mail.text!.match(/https:\/\/\S+/)![0]
    const link = new URL(url)
    expect(link.origin + link.pathname).toBe('https://synergify.com/silence/auth/verify')
    expect(link.searchParams.get('token')).toBeTruthy()
    link.searchParams.delete('token')
    expect(link.search).toBe(locale === 'en' || locale === 'ru' ? '?locale=' + locale : '')
    expect(mail.html).toContain('href="' + url.replaceAll('&', '&amp;') + '"')
  })

  it('a request from «Тишина» links to the academy and names that course', async () => {
    const res = await handleSendLink(sendLink('synergify.com', { email: 'a@example.com', return_to: 'https://synergify.com/silence' }), makeEnv(), ctx)
    expect(res.status).toBe(200)
    const m = magicMail()
    expect(m.html).toContain('https://synergify.com/silence/auth/verify?token=')
    expect(m.text).toContain('«Тишина, в которой слышно»')
    expect(m.from).toContain('Тишина, в которой слышно')
    expect(m.text).not.toContain('Точка Сборки')
  })

  it('no or unknown return_to falls back to Точка Сборки (no open redirect through the email)', async () => {
    for (const return_to of [undefined, 'https://evil.example/phish']) {
      sesMock.mockClear()
      await handleSendLink(sendLink('ai.synergify.com', { email: 'b@example.com', return_to }), makeEnv(), ctx)
      const m = magicMail()
      expect(m.html).toContain('https://ai.synergify.com/auth/verify?token=')
      expect(m.html).not.toContain('evil.example')
      expect(m.text).toContain('«Точка Сборки»')
    }
  })
})

describe('logout clears the whole school session', () => {
  it('on a school host both the host-only and the domain cookie are cleared', async () => {
    const res = await handleLogout(new Request('https://synergify.com/api/auth/logout', { method: 'POST' }), makeEnv())
    const cookies = res.headers.getSetCookie()
    expect(cookies).toHaveLength(2)
    expect(cookies.some((c) => c.includes('Domain=.synergify.com') && c.includes('Max-Age=0'))).toBe(true)
  })
})
