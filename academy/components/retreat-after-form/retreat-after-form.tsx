'use client'

import { useState } from 'react'
import type { Locale } from '../../lib/dictionaries'
import {
  AFTER_QUESTIONS, DEFAULT_AFTER_ON, afterFormText, afterQuestions, afterTemplateCsv, type AfterQuestionId,
} from '../../lib/retreat-after-form/questions'
import { QuestionnaireStyles } from '../retreat-guest-form/questionnaire-styles'
import { button, card, h2, printPart } from '../retreat-guest-form/styles'
import { download } from '../retreat-timeline/download'
import { AfterAnswersPanel } from './answers-panel'
import { AFTER_UI } from './ui'

export function RetreatAfterForm({ locale }: { locale: Locale }) {
  const t = AFTER_UI[locale]
  const [on, setOn] = useState(DEFAULT_AFTER_ON)
  const [notice, setNotice] = useState('')
  const [preview, setPreview] = useState(false)
  const enabled = new Set(afterQuestions(on).map((q) => q.id))
  const text = afterFormText(on, locale)

  function toggle(id: AfterQuestionId, checked: boolean) {
    setOn((current) => checked ? [...current, id] : current.filter((question) => question !== id))
    setNotice('')
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setNotice(t.copied)
    } catch {
      setPreview(true)
      setNotice(t.copyFailed)
    }
  }

  return (
    <>
      <QuestionnaireStyles />
      <div className="gf-screen">
        <h2 id="after-questions" style={h2}>{t.builder}</h2>
        <p>{t.builderLead}</p>
        <fieldset aria-labelledby="after-questions" style={{ ...card, margin: '1rem 0', minWidth: 0 }}>
          {AFTER_QUESTIONS.map((q) => {
            const hint = q.id === 'name' ? t.required
              : q.id === 'publish' && !enabled.has('review') ? t.withReview
              : q.id === 'publishName' && !enabled.has('publish') ? t.withPublish : ''
            return (
              <label key={q.id} className="gf-q">
                <input type="checkbox" checked={enabled.has(q.id)} disabled={Boolean(hint)} onChange={(event) => toggle(q.id, event.target.checked)} />
                <span>{q.text[locale]} {hint && <span className="gf-route">({hint})</span>}</span>
              </label>
            )
          })}
        </fieldset>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', margin: '1rem 0' }}>
          <button className="a-btn-dark" onClick={() => void copy()}>{t.copy}</button>
          <button className="a-btn-dark" onClick={() => printPart('form')}>{t.print}</button>
          <button style={button} onClick={() => download(
            `post-retreat-headers.${locale}.csv`, afterTemplateCsv(on, locale), 'text/csv;charset=utf-8',
          )}>{t.template}</button>
        </div>
        <div role="status">{notice}</div>
        <details style={card} open={preview} onToggle={(event) => setPreview(event.currentTarget.open)}>
          <summary style={{ cursor: 'pointer' }}>{t.preview}</summary>
          <pre style={{ whiteSpace: 'pre-wrap', fontFamily: 'inherit', margin: '0.75rem 0 0' }}>{text}</pre>
        </details>
      </div>
      <AfterAnswersPanel locale={locale} />
      <div className="gf-print-form" aria-hidden="true">
        <pre style={{ whiteSpace: 'pre-wrap', fontFamily: 'inherit', fontSize: '11pt', lineHeight: 1.7 }}>{text}</pre>
      </div>
    </>
  )
}
