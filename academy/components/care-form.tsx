'use client'

import { useEffect, useState } from 'react'
import type { Locale } from '../lib/registry'
import type { CareFormCopy } from '../lib/care'
import { sendCare, type CareFields } from '../lib/care-submit'

const input: React.CSSProperties = {
  width: '100%', padding: '0.75rem', background: 'var(--care-field-bg, var(--bg-surface))',
  border: '1px solid var(--care-border, var(--border-color))',
  borderRadius: 'var(--radius)', color: 'var(--care-text, var(--text-primary))', fontFamily: 'var(--font-body)', fontSize: 'var(--text-base)',
  boxSizing: 'border-box',
}
const label: React.CSSProperties = { display: 'block', marginBottom: '0.5rem', color: 'var(--care-text, var(--text-primary))', fontWeight: 500 }
const hint: React.CSSProperties = { color: 'var(--text-muted)', fontSize: 'var(--text-sm)', margin: '0.4rem 0 0' }
const field: React.CSSProperties = { marginBottom: '1.5rem' }
const alert: React.CSSProperties = { color: 'var(--care-error, var(--crit))', fontSize: 'var(--text-sm)', margin: '0 0 1rem' }
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

interface Props {
  locale: Locale
  t: CareFormCopy
  fixed?: Pick<CareFields, 'topic' | 'pageUrl'>
}

/** Форма службы заботы школы → POST /api/care (воркер; маршрут академии). */
export function CareForm({ locale, t, fixed }: Props) {
  const [f, setF] = useState<CareFields>({ topic: '', message: '', email: '', pageUrl: '', company: '' })
  const [ready, setReady] = useState(false)
  const [invalid, setInvalid] = useState(false)
  const [status, setStatus] = useState<'idle' | 'loading' | 'ok' | 'rate-limited' | 'error'>('idle')

  useEffect(() => {
    setReady(true)
    if (fixed) return
    // Вошедший ученик — email подставляется; страница, откуда пришли (тот же сайт), — в «где случилось».
    fetch('/api/auth/me', { credentials: 'include', signal: AbortSignal.timeout(5_000) })
      .then((r) => (r.ok ? r.json() : {}))
      .then((d: { email?: string }) => {
        const email = typeof d.email === 'string' ? d.email : ''
        if (email) setF((p) => (p.email ? p : { ...p, email }))
      })
      .catch(() => {})
    try {
      const ref = document.referrer
      if (ref && new URL(ref).origin === window.location.origin) setF((p) => (p.pageUrl ? p : { ...p, pageUrl: ref }))
    } catch { /* нет referrer — поле пустое */ }
  }, [fixed])

  const set = (k: keyof CareFields) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setF((p) => ({ ...p, [k]: e.target.value }))

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    const fields = { ...f, ...fixed }
    const bad = !t.topics.some((x) => x.key === fields.topic) ||
      fields.message.trim().length < t.limits.messageMin || !EMAIL_RE.test(fields.email.trim())
    setInvalid(bad)
    if (bad) return
    setStatus('loading')
    setStatus(await sendCare(fetch, locale, fields))
  }

  if (status === 'ok') {
    return (
      <p role="status" style={{
        border: '1px solid var(--care-border, var(--accent))', background: 'var(--care-field-bg, var(--accent-wash))',
        borderRadius: 'var(--radius)', padding: '1.5rem', color: 'var(--care-text, var(--text-primary))', lineHeight: 1.6, margin: 0,
      }}>
        {t.success}
      </p>
    )
  }

  return (
    <form method="post" onSubmit={onSubmit} noValidate>
      <noscript>{locale === 'en' ? 'This form needs JavaScript.' : 'Для этой формы нужен JavaScript.'}</noscript>
      <fieldset disabled={!ready} style={{ display: 'flex', flexDirection: 'column', border: 0, padding: 0, margin: 0, minWidth: 0 }}>
        {fixed ? <input type="hidden" name="topic" value={fixed.topic} /> : <div style={field}>
          <label htmlFor="care-topic" style={label}>{t.topicLabel}</label>
          <select id="care-topic" name="topic" value={f.topic} onChange={set('topic')} required style={input}
            aria-describedby={invalid ? 'care-error' : undefined}>
            <option value="">{t.topicPlaceholder}</option>
            {t.topics.map((o) => <option key={o.key} value={o.key}>{o.label}</option>)}
          </select>
        </div>}
        <div style={field}>
          <label htmlFor="care-message" style={label}>{t.messageLabel}</label>
          <textarea id="care-message" name="message" rows={6} value={f.message} onChange={set('message')} required
            maxLength={t.limits.messageMax} aria-describedby={t.messageHint ? 'care-message-hint' : undefined} style={{ ...input, resize: 'vertical' }} />
          {t.messageHint && <p id="care-message-hint" style={hint}>{t.messageHint}</p>}
        </div>
        <div style={field}>
          <label htmlFor="care-email" style={label}>{t.emailLabel}</label>
          <input id="care-email" name="email" type="email" autoComplete="email" value={f.email} onChange={set('email')} required
            aria-describedby={t.emailHint ? 'care-email-hint' : undefined} style={input} />
          {t.emailHint && <p id="care-email-hint" style={hint}>{t.emailHint}</p>}
        </div>
        {fixed ? <input type="hidden" name="pageUrl" value={fixed.pageUrl} /> : <div style={field}>
          <label htmlFor="care-page" style={label}>{t.pageUrlLabel}</label>
          <input id="care-page" name="pageUrl" type="url" inputMode="url" value={f.pageUrl} onChange={set('pageUrl')}
            maxLength={t.limits.pageUrlMax} aria-describedby="care-page-hint" style={input} />
          <p id="care-page-hint" style={hint}>{t.pageUrlHint}</p>
        </div>}
        {/* Honeypot — скрыт от людей; сервер молча отбрасывает заполненное. */}
        <input type="text" name="company" tabIndex={-1} autoComplete="off" aria-hidden="true" value={f.company} onChange={set('company')}
          style={{ position: 'absolute', left: '-9999px', width: '1px', height: '1px', opacity: 0 }} />
        {invalid && <p id="care-error" role="alert" style={alert}>{t.requiredError}</p>}
        {status === 'error' && <p role="alert" style={alert}>{t.error}</p>}
        {status === 'rate-limited' && <p role="alert" style={alert}>{t.rateLimited}</p>}
        <button type="submit" className={fixed ? 'a-btn-light' : 'a-btn-dark'} disabled={status === 'loading'}
          style={{ alignSelf: 'flex-start', cursor: status === 'loading' ? 'wait' : undefined }}>
          {status === 'loading' ? t.submitting : t.submit}
        </button>
      </fieldset>
    </form>
  )
}
