'use client'

import { shellPath } from '../../lib/paths'
import { useState, useEffect } from 'react'
import type { Locale } from '../../lib/dictionaries'
import { readRsvp } from '../../lib/speedreading/rsvp-store'
import { readSchulte } from '../../lib/speedreading/schulte-store'
import { readWpmTest } from '../../lib/speedreading/wpm-test-store'
import { summarizeProgress, type ProgressSummary } from '../../lib/speedreading/progress'
import { isEideticsLive } from '../../lib/eidetics/course'
import { EIDETICS_UI } from '../../lib/eidetics/ui'

// Перенесён из LMS (SpeedreadingHub). Мост к кошельку Cognitive Shards отрезан:
// в академии кошелька нет, прогресс живёт только в localStorage.

const TRAINERS = {
  ru: [
    { slug: 'rsvp', name: 'RSVP-читалка', desc: 'Слова вспышками с регулируемой скоростью' },
    { slug: 'schulte', name: 'Таблицы Шульте', desc: 'Числа по порядку, боковым зрением' },
    { slug: 'test', name: 'Тест скорости', desc: 'Замер с поправкой на понимание' },
  ],
  en: [
    { slug: 'rsvp', name: 'RSVP reader', desc: 'Words flashed at an adjustable pace' },
    { slug: 'schulte', name: 'Schulte tables', desc: 'Numbers in order, with side vision' },
    { slug: 'test', name: 'Reading-speed test', desc: 'Measured, adjusted for comprehension' },
  ],
}

const T = {
  ru: {
    trainers: 'тренажёры', memory: 'память', progress: 'твой прогресс',
    empty: 'Пройди любой тренажёр — здесь появится прогресс.',
    rsvp: 'Ритм', schulte: 'Периферийка', wpm: 'Скорость',
    sessions: 'сессий', last: 'последняя', best: 'лучшее',
    wpmU: 'сл/мин', sec: 'с', sizes: 'размеры', effective: 'эффективная', vsFirst: 'к первому',
  },
  en: {
    trainers: 'trainers', memory: 'memory', progress: 'your progress',
    empty: 'Try any trainer — your progress will show up here.',
    rsvp: 'Rhythm', schulte: 'Side vision', wpm: 'Speed',
    sessions: 'sessions', last: 'last', best: 'best',
    wpmU: 'wpm', sec: 's', sizes: 'sizes', effective: 'effective', vsFirst: 'vs first',
  },
}

const label: React.CSSProperties = {
  color: 'var(--text-primary)', fontSize: 'var(--text-lg)', margin: '0 0 0.75rem',
}

const description: React.CSSProperties = {
  display: 'block', color: 'var(--text-muted)', fontSize: 'var(--text-sm)', marginTop: '0.25rem', lineHeight: 1.5,
}

export function TrainersHub({ locale }: { locale: Locale }) {
  const t = T[locale]
  const eid = EIDETICS_UI[locale].hubCard
  const [summary, setSummary] = useState<ProgressSummary | null>(null)

  useEffect(() => {
    setSummary(summarizeProgress(readRsvp(), readSchulte(), readWpmTest()))
  }, [])

  const s = summary
  const has = s !== null && (s.rsvpSessions > 0 || s.schulteBestMs !== null || s.wpmCount > 0)

  return (
    <section style={{ marginTop: '3.5rem' }}>
      <h2 style={label}>{t.trainers}</h2>
      <ul className="a-list" style={{ marginBottom: '3rem' }}>
        {TRAINERS[locale].map(tr => (
          <li key={tr.slug}>
            <a className="a-link" href={shellPath(locale, `trainers/${tr.slug}`)}>{tr.name}</a>
            <span style={description}>{tr.desc}</span>
          </li>
        ))}
      </ul>

      <h2 style={label}>{t.memory}</h2>
      <ul className="a-list" style={{ marginBottom: '3rem' }}>
        <li>
          {isEideticsLive() ? (
            <a className="a-link" href={shellPath(locale, 'trainers/eidetics')}>{eid.name}</a>
          ) : (
            <span>{eid.name} · {EIDETICS_UI[locale].badge}</span>
          )}
          <span style={description}>{eid.desc}</span>
        </li>
      </ul>

      <h2 style={label}>{t.progress}</h2>
      {!has ? (
        <p style={{ fontSize: 'var(--text-sm)', color: 'var(--text-muted)', margin: 0 }}>{t.empty}</p>
      ) : (
        <div style={{ display: 'grid', gap: '0.5rem', fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>
          {s!.rsvpSessions > 0 && (
            <div><b style={{ color: 'var(--text-primary)' }}>{t.rsvp}</b>: {s!.rsvpSessions} {t.sessions}{s!.rsvpLastWpm !== null ? ` · ${t.last} ${s!.rsvpLastWpm} ${t.wpmU}` : ''}</div>
          )}
          {s!.schulteBestMs !== null && (
            <div><b style={{ color: 'var(--text-primary)' }}>{t.schulte}</b>: {t.best} {(s!.schulteBestMs / 1000).toFixed(1)} {t.sec} · {t.sizes} {s!.schulteSizes.join(', ')}</div>
          )}
          {s!.wpmCount > 0 && (
            <div>
              <b style={{ color: 'var(--text-primary)' }}>{t.wpm}</b>: {t.effective} {s!.wpmLatestEff} {t.wpmU}
              {s!.wpmDelta !== null && s!.wpmCount > 1 ? ` · ${s!.wpmDelta >= 0 ? '+' : ''}${s!.wpmDelta} ${t.vsFirst}` : ''}
            </div>
          )}
        </div>
      )}
    </section>
  )
}
