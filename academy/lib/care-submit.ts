import type { Locale } from './registry'

export type CareFields = { topic: string; message: string; email: string; pageUrl: string; company: string }

export async function sendCare(fetchImpl: typeof fetch, locale: Locale, fields: CareFields) {
  const { topic, message, email, pageUrl, company } = fields
  try {
    const res = await fetchImpl('/api/care', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(15_000),
      body: JSON.stringify({ site: 'academy', locale, topic, message: message.trim(), email: email.trim(), pageUrl: pageUrl.trim(), company }),
    })
    return res.ok ? 'ok' : res.status === 429 ? 'rate-limited' : 'error'
  } catch {
    return 'error'
  }
}
