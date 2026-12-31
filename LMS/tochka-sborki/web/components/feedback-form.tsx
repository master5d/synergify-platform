'use client'

import { useState } from 'react'
import { IS_MIRROR } from '@/lib/mirror'
import { unclearPayload } from '@/lib/feedback-place'
import { getDictionary, type Locale } from '@/lib/dictionaries'
import { LikertScale } from './likert-scale'

interface FeedbackPayload {
  lesson: string
  locale: Locale
  unclear: string
  place?: string
  recommend?: string
  impact?: string
  apply?: string
  other?: string
}

async function postFeedback(payload: FeedbackPayload) {
  const response = await fetch('/api/feedback', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(15000),
    body: JSON.stringify(payload),
  })
  return response.ok
}

export function UnclearFeedback({ lesson, locale, phase }: { lesson: string; locale: Locale; phase?: number }) {
  const t = getDictionary(locale).feedback
  const [sections, setSections] = useState<{ id: string; title: string }[]>([])
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
  if (IS_MIRROR) return null

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const payload = unclearPayload(lesson, locale, new FormData(event.currentTarget), phase)
    if (!payload) {
      setStatus('error')
      return
    }
    setStatus('loading')
    try {
      const ok = await postFeedback(payload)
      setStatus(ok ? 'success' : 'error')
    } catch {
      setStatus('error')
    }
  }

  return (
    <details style={{ marginTop: '1rem' }} onToggle={event => {
      if (phase || !event.currentTarget.open) return
      const headings = document.querySelectorAll('#lesson-start [id^="section-"]')
      setSections(Array.from(headings, h => ({ id: h.id, title: h.textContent ?? '' })))
    }}>
      <summary style={{ cursor: 'pointer', color: 'var(--text-accent)' }}>
        {locale === 'en' ? 'Something unclear?' : 'Непонятно'}
      </summary>
      {status === 'success' ? <p role="status">{t.successMessage}</p> : (
        <form onSubmit={submit} style={{ display: 'grid', gap: '.75rem', marginTop: '.75rem' }}>
          {sections.length > 0 && (
            <select name="section" aria-label={locale === 'en' ? 'Section' : 'Раздел'} style={{ maxWidth: '100%' }}>
              <option value="lesson-start">{locale === 'en' ? 'Start of lesson' : 'Начало урока'}</option>
              {sections.map(s => <option key={s.id} value={s.id}>{s.title}</option>)}
            </select>
          )}
          <label>
            {locale === 'en' ? 'What would you like explained?' : 'Что хотелось бы разобрать подробнее?'}
            <textarea required name="unclear" rows={3} style={{
              width: '100%', border: '1px solid var(--border-color)', background: 'var(--bg-surface)',
              borderRadius: 'var(--radius)', color: 'var(--text-primary)', padding: '.75rem',
            }} />
          </label>
          {status === 'error' && <p role="alert">{t.errorMessage}</p>}
          <button type="submit" disabled={status === 'loading'} style={{ justifySelf: 'start', color: 'var(--text-accent)', cursor: 'pointer' }}>
            {status === 'loading' ? t.submitting : t.submit}
          </button>
        </form>
      )}
    </details>
  )
}

interface FeedbackFormProps {
  locale?: Locale
  modules: string[]
}

export function FeedbackForm({ locale = 'ru', modules }: FeedbackFormProps) {
  const t = getDictionary(locale).feedback
  const [lesson, setLesson] = useState('')
  const [recommend, setRecommend] = useState('')
  const [impact, setImpact] = useState('')
  const [apply, setApply] = useState('')
  const [unclear, setUnclear] = useState('')
  const [other, setOther] = useState('')
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')

  if (IS_MIRROR) return null

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setStatus('loading')
    try {
      const ok = await postFeedback({ lesson, recommend, impact, apply, unclear, other, locale })
      setStatus(ok ? 'success' : 'error')
    } catch {
      setStatus('error')
    }
  }

  if (status === 'success') {
    return (
      <div style={{
        padding: '2rem',
        border: '1px solid var(--text-accent)',
        borderRadius: 'var(--radius)',
        color: 'var(--text-accent)',
        fontFamily: 'var(--font-mono)',
        fontSize: '0.875rem',
      }}>
        {t.successMessage}
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column' }}>
      <div style={{ marginBottom: '2rem' }}>
        <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-primary)', fontWeight: 600 }}>
          {t.moduleLabel}
        </label>
        <select
          value={lesson}
          onChange={e => setLesson(e.target.value)}
          required
          style={{
            width: '100%',
            padding: '0.75rem',
            background: 'var(--bg-surface)',
            border: '1px solid var(--border-color)',
            borderRadius: 'var(--radius)',
            color: 'var(--text-primary)',
            fontFamily: 'var(--font-mono)',
            fontSize: '0.875rem',
          }}
        >
          <option value="">{t.modulePlaceholder}</option>
          {modules.map(m => <option key={m} value={m}>{m}</option>)}
        </select>
      </div>

      <LikertScale
        name="recommend"
        label={t.recommendLabel}
        value={recommend}
        onChange={setRecommend}
        disagree={t.likertDisagree}
        agree={t.likertAgree}
      />
      <LikertScale
        name="impact"
        label={t.impactLabel}
        value={impact}
        onChange={setImpact}
        disagree={t.likertDisagree}
        agree={t.likertAgree}
      />
      <LikertScale
        name="apply"
        label={t.applyLabel}
        value={apply}
        onChange={setApply}
        disagree={t.likertDisagree}
        agree={t.likertAgree}
      />

      <div style={{ marginBottom: '2rem' }}>
        <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-primary)', fontWeight: 600 }}>
          {t.unclearLabel}
        </label>
        <textarea
          value={unclear}
          onChange={e => setUnclear(e.target.value)}
          rows={3}
          style={{
            width: '100%',
            padding: '0.75rem',
            background: 'var(--bg-surface)',
            border: '1px solid var(--border-color)',
            borderRadius: 'var(--radius)',
            color: 'var(--text-primary)',
            fontFamily: 'var(--font-mono)',
            fontSize: '0.875rem',
            resize: 'vertical',
            boxSizing: 'border-box',
          }}
        />
      </div>

      <div style={{ marginBottom: '2rem' }}>
        <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-primary)', fontWeight: 600 }}>
          {t.otherLabel}
        </label>
        <textarea
          value={other}
          onChange={e => setOther(e.target.value)}
          rows={3}
          style={{
            width: '100%',
            padding: '0.75rem',
            background: 'var(--bg-surface)',
            border: '1px solid var(--border-color)',
            borderRadius: 'var(--radius)',
            color: 'var(--text-primary)',
            fontFamily: 'var(--font-mono)',
            fontSize: '0.875rem',
            resize: 'vertical',
            boxSizing: 'border-box',
          }}
        />
      </div>

      {status === 'error' && (
        <p style={{ color: 'var(--crit)', marginBottom: '1rem', fontSize: '0.875rem' }}>
          {t.errorMessage}
        </p>
      )}

      <button
        type="submit"
        disabled={status === 'loading'}
        style={{
          padding: '0.875rem 2rem',
          background: 'var(--text-accent)',
          color: 'var(--text-on-accent)',
          fontWeight: 900,
          fontFamily: 'var(--font-mono)',
          fontSize: '0.875rem',
          textTransform: 'uppercase',
          letterSpacing: '0.08em',
          borderRadius: 'var(--radius)',
          border: 'none',
          cursor: status === 'loading' ? 'wait' : 'pointer',
          alignSelf: 'flex-start',
        }}
      >
        {status === 'loading' ? t.submitting : t.submit}
      </button>
    </form>
  )
}
