'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { getDictionary, type Locale } from '../../lib/dictionaries'

type Status = 'idle' | 'sending' | 'sent' | 'confirmed' | 'error'

export function CircleForm({ locale }: { locale: Locale }) {
  const { circle: t, join } = getDictionary(locale).academy
  const [status, setStatus] = useState<Status>('idle')

  useEffect(() => {
    const result = new URLSearchParams(window.location.search).get('circle')
    if (result === 'ok') setStatus('sent')
    // The confirmation page on the mail host sends people back here.
    if (result === 'confirmed') setStatus('confirmed')
    if (result === 'invalid' || result === 'error') setStatus('error')
  }, [])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (status === 'sending') return
    const form = event.currentTarget
    const fields = new FormData(form)
    setStatus('sending')
    try {
      const response = await fetch('/api/circle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: String(fields.get('email')).trim(),
          website: fields.get('website'),
          lang: locale,
        }),
        signal: AbortSignal.timeout(10_000),
      })
      if (!response.ok || response.headers.get('content-type')?.includes('text/html')) {
        setStatus('error')
        return
      }
      form.reset()
      setStatus('sent')
    } catch {
      setStatus('error')
    }
  }

  return (
    <form className="circle-form" action="/api/circle" method="post" onSubmit={submit}>
      <label htmlFor="circle-email">{t.label}</label>
      <input id="circle-email" type="email" name="email" required autoComplete="email"
        placeholder={t.placeholder} aria-describedby="circle-note" readOnly={status === 'sending'}
        onChange={() => setStatus('idle')} />
      <input type="text" name="website" hidden tabIndex={-1} autoComplete="off" />
      <input type="hidden" name="lang" value={locale} />
      <button className="a-btn-dark" type="submit" disabled={status === 'sending'}>{join}</button>
      <p id="circle-note">{t.note}</p>
      <p role="status" aria-live="polite" className={status === 'error' ? 'circle-error' : undefined}>
        {status !== 'idle' && t[status]}
      </p>
    </form>
  )
}
