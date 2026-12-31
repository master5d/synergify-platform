'use client'

import { UnclearFeedback } from './feedback-form'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { getDictionary, type Locale } from '@/lib/dictionaries'
import { useUnitProgress } from '@/lib/unit-progress'
import { reportUnitCompleted, reportUnitViewed, type CourseOutline } from '@/lib/progress-sync'
import { COURSE } from '@/lib/course'
import type { UnitReference } from '@/lib/learn-prompt-reference'
import { useProgressBackfill } from '@/lib/use-progress-backfill'

// Prose-разметка юнита (Ф4 S1): вторая оболочка над тем же MDX.
// Курс без фаз получает сплошной текст без ложной шкалы из четырёх шагов —
// но сохраняет хлебную крошку, отметку «пройдено» и переход к следующему уроку,
// то есть прогресс-контур платформы у обоих форматов ОДИН.
interface Props {
  moduleSlug: string
  unitSlug: string
  nextUnitSlug: string | null
  moduleTitle: string
  unitIndex: number
  totalUnits: number
  locale?: Locale
  /** Структура курса — для серверного прогресса (lib/progress-sync.ts). */
  outline?: CourseOutline
  /** Эталон юнита для компаньона — общий пропс оболочек; prose-разметка блока «Учиться с ИИ» не показывает. */
  reference?: UnitReference | null
  children: React.ReactNode
}

export function UnitProse({
  moduleSlug,
  unitSlug,
  nextUnitSlug,
  moduleTitle,
  unitIndex,
  totalUnits,
  locale = 'ru',
  outline,
  children,
}: Props) {
  const t = getDictionary(locale).wizard
  const prefix = locale === 'en' ? '/en' : ''
  const router = useRouter()
  const { markCompleted } = useUnitProgress()
  // Пройденное без входа — на сервер после логина (курсы с gates.auth: false).
  useProgressBackfill(outline)
  const [done, setDone] = useState(false)
  const viewedUnitRef = useRef<string | null>(null)

  useEffect(() => {
    const unitKey = `${moduleSlug}/${unitSlug}`
    if (viewedUnitRef.current === unitKey) return
    viewedUnitRef.current = unitKey
    void reportUnitViewed({ course: COURSE.progressKey, moduleSlug, unitSlug })
  }, [moduleSlug, unitSlug])

  // The gate may mount the lesson after native fragment navigation has finished.
  useEffect(() => {
    const anchor = window.location.hash.slice(1)
    if (/^(lesson-start|section-[1-9]\d{0,2})$/.test(anchor)) {
      document.getElementById(anchor)?.scrollIntoView()
    }
  }, [moduleSlug, unitSlug])

  function handleComplete() {
    markCompleted(moduleSlug, unitSlug)
    void reportUnitCompleted({ course: COURSE.progressKey, moduleSlug, unitSlug, outline })
    setDone(true)
  }

  function handleNextUnit() {
    router.push(nextUnitSlug
      ? `${prefix}/lessons/${moduleSlug}/${nextUnitSlug}/`
      : `${prefix}/lessons/${moduleSlug}/`)
  }

  return (
    <div>
      <div style={{
        fontFamily: 'var(--font-mono)',
        fontSize: 'var(--text-xs)',
        color: 'var(--text-secondary)',
        marginBottom: '1.5rem',
      }}>
        {moduleTitle} · {t.unit(unitIndex + 1, totalUnits)}
      </div>

      <div id="lesson-start" style={{ minHeight: '40vh', scrollMarginTop: '4rem' }}>{children}</div>
      <UnclearFeedback key={unitSlug} lesson={`${moduleSlug}/${unitSlug}`} locale={locale} />

      <div style={{
        marginTop: '2.5rem',
        paddingTop: '1.5rem',
        borderTop: '1px solid var(--border-color)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: '1rem',
      }}>
        <span style={{
          fontFamily: 'var(--font-mono)',
          fontSize: 'var(--text-xs)',
          color: 'var(--text-secondary)',
          opacity: done ? 1 : 0,
        }}>
          {t.done}
        </span>
        {done ? (
          <button
            onClick={handleNextUnit}
            style={{
              padding: '0.75rem 1.25rem',
              background: 'var(--text-accent)',
              border: 'none',
              color: 'var(--text-on-accent)',
              borderRadius: 8,
              cursor: 'pointer',
              fontWeight: 600,
            }}
          >
            {nextUnitSlug ? t.nextUnit : t.moduleComplete}
          </button>
        ) : (
          <button
            onClick={handleComplete}
            style={{
              padding: '0.75rem 1.25rem',
              background: 'var(--text-accent)',
              border: 'none',
              color: 'var(--text-on-accent)',
              borderRadius: 8,
              cursor: 'pointer',
              fontWeight: 600,
            }}
          >
            {t.complete}
          </button>
        )}
      </div>
    </div>
  )
}
