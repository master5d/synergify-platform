'use client'

import { useRef, useState } from 'react'
import type { Locale } from '../../lib/dictionaries'
import { summarizeAfter, type YesNo } from '../../lib/retreat-after-form/answers'
import { AFTER_QUESTIONS, YES_NO } from '../../lib/retreat-after-form/questions'
import { decodeCsvBytes, isSpreadsheetBytes } from '../../lib/retreat-core/csv'
import { readAnswers } from '../../lib/retreat-core/form-answers'
import { button, card, h2 } from '../retreat-guest-form/styles'
import { AFTER_UI } from './ui'

const textStyle = { whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' } as const

export function AfterAnswersPanel({ locale }: { locale: Locale }) {
  const t = AFTER_UI[locale]
  const input = useRef<HTMLInputElement>(null)
  const importId = useRef(0)
  const [summary, setSummary] = useState<ReturnType<typeof summarizeAfter> | null>(null)
  const [notice, setNotice] = useState('')

  function clear() {
    importId.current += 1
    setSummary(null)
    setNotice('')
  }

  async function load(file: File) {
    clear()
    const id = importId.current
    try {
      const bytes = new Uint8Array(await file.arrayBuffer())
      if (id !== importId.current) return
      if (isSpreadsheetBytes(bytes)) { setNotice(t.badFile); return }
      const table = readAnswers(decodeCsvBytes(bytes, locale === 'en' ? 'windows-1252' : 'windows-1251'), true)
      if (!table.rows.length) { setNotice(t.noRows); return }
      setSummary(summarizeAfter(table))
    } catch {
      if (id === importId.current) setNotice(t.badFile)
    }
  }

  const choice = (value: YesNo, consent: boolean) => {
    if (value === 'yes' || value === 'no') return YES_NO[locale][value]
    if (value === 'missing') return consent ? t.missingConsent : t.noValue
    return consent ? t.unknownConsent : t.unknown
  }

  return (
    <section className="gf-screen">
      <h2 style={h2}>{t.answers}</h2>
      <p>{t.answersLead}</p>
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', margin: '1rem 0' }}>
        <button style={button} onClick={() => input.current?.click()}>{t.upload}</button>
        <input ref={input} type="file" accept=".csv,text/csv" hidden aria-label={t.upload} onChange={(event) => {
          const file = event.target.files?.[0]
          event.target.value = ''
          if (file) void load(file)
        }} />
        {(summary || notice) && <button style={button} onClick={clear}>{t.clear}</button>}
      </div>
      <div role="status">
        {notice && <p>{notice}</p>}
        {summary && <p>{t.totals(summary.answers.length, summary.recommended)}</p>}
      </div>
      {summary && (
        <div style={{ display: 'grid', gap: '1rem' }}>
          {summary.missingColumns.length > 0 && <p>{t.missingColumns}: {
            AFTER_QUESTIONS.filter((q) => summary.missingColumns.includes(q.id)).map((q) => q.short[locale]).join(', ')
          }</p>}
          {summary.replacedRows.length > 0 && <p>{t.replaced}: {summary.replacedRows.join(', ')}</p>}
          <div className="gf-sections">
            <section style={card}>
              <h3>{t.publishable}</h3>
              {summary.publishable.length ? (
                <ul style={{ paddingLeft: '1.25rem' }}>
                  {summary.publishable.map((review) => (
                    <li key={review.row} style={textStyle}><p>{review.text}</p><p>{review.name ?? t.withoutName}</p></li>
                  ))}
                </ul>
              ) : <p>{t.noReviews}</p>}
            </section>
            <section style={card}>
              <h3>{t.privateReviews}</h3>
              {summary.privateReviews.length ? (
                <ul style={{ paddingLeft: '1.25rem' }}>
                  {summary.privateReviews.map((review) => <li key={review.row} style={textStyle}>{t.row(review.row)} · {review.text}</li>)}
                </ul>
              ) : <p>{t.noReviews}</p>}
            </section>
          </div>
          <details style={card}>
            <summary style={{ cursor: 'pointer' }}>{t.allAnswers}</summary>
            {summary.answers.map((answer) => (
              <section key={answer.row} style={textStyle}>
                <h3>{t.row(answer.row)}{answer.name && ` · ${answer.name}`}</h3>
                {!answer.name && <p>{t.noName}</p>}
                <dl>
                  {AFTER_QUESTIONS.filter((q) => q.id !== 'name').map((q) => (
                    <div key={q.id} style={{ marginBottom: '0.5rem' }}>
                      <dt>{q.short[locale]}</dt>
                      <dd style={{ margin: 0, color: 'var(--text-secondary)' }}>
                        {q.id === 'review' || q.id === 'remove' ? answer[q.id] || t.noValue : choice(answer[q.id], q.id !== 'recommend')}
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>
            ))}
          </details>
        </div>
      )}
    </section>
  )
}
