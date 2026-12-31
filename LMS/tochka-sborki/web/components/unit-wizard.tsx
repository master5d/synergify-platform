'use client'

import { useEffect, useRef, useState } from 'react'
import { phaseStep } from '@/lib/feedback-place'
import { UnclearFeedback } from './feedback-form'
import { useRouter } from 'next/navigation'
import { UnitWizardContext } from './unit-wizard-context'
import { useUnitProgress } from '@/lib/unit-progress'
import { reportUnitCompleted, reportUnitViewed, type CourseOutline } from '@/lib/progress-sync'
import { getDictionary, type Locale } from '@/lib/dictionaries'
import { SKINS_META } from '@/lib/rpg/skins-meta'
import { getUnitFraming } from '@/lib/rpg/unit-framing'
import type { SkinPack, WorldSkin } from '@/lib/rpg/types'
import { useShards } from '@/lib/cs/use-shards'
import { usePacing } from '@/lib/pacing/use-pacing'
import { suggestModeFromCalibration } from '@/lib/pacing/suggest-mode'
import { MODE } from '@/lib/cs/modes'
import { getAppliedChallenge } from '@/lib/cs/applied-challenge'
import { buildLearnPrompt, buildBootstrapDeepLink } from '@/lib/learn-prompt'
import type { UnitReference } from '@/lib/learn-prompt-reference'
import { LearnWithAI } from '@/components/learn-with-ai'
import { LearnWithAIDock } from '@/components/learn-with-ai-dock'
import { ModeSelector } from '@/components/cs/mode-selector'
import { CycleComplete } from '@/components/cs/cycle-complete'
import type { Mode } from '@/lib/cs/types'
import type { RelationalStyle } from '@/lib/intake/types'
import { HelpTip } from '@/components/help/help-tip'
import { IntroCard } from '@/components/help/intro-card'
import { BreakInterstitial } from '@/components/break-interstitial'
import { resolveBreaks } from '@/lib/breaks/data'
import { shouldBreak } from '@/lib/breaks/should-break'
import type { ResolvedBreak } from '@/lib/breaks/types'
import { todayCount, currentStreak, recentDowngrade } from '@/lib/pacing/derive'
import { REST_DAILY, REST_STREAK } from '@/lib/pacing/thresholds'
import { localDate } from '@/lib/quests/daily-store'
import { COURSE } from '@/lib/course'
import { readStore } from '@/lib/spaced-review'
import { fadeModules, fadeSignal, type FadeSignal } from '@/lib/learn-prompt-fading'
import { useProgressBackfill } from '@/lib/use-progress-backfill'

const PHASE_COLORS = ['var(--phase-1)', 'var(--phase-2)', 'var(--phase-3)', 'var(--phase-4)']
const TOTAL_STEPS = 4
/** Слой геймификации включает курс (course.config.features.rpg). */
const RPG = COURSE.features.rpg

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
  /** Эталон юнита для полного промпта компаньона (Педагогика 5); собирается на сервере из данных pack'а. */
  reference?: UnitReference | null
  children: React.ReactNode
}

export function UnitWizard({
  moduleSlug,
  unitSlug,
  nextUnitSlug,
  moduleTitle,
  unitIndex,
  totalUnits,
  locale = 'ru',
  outline,
  reference = null,
  children,
}: Props) {
  const t = getDictionary(locale).wizard
  const PHASE_LABELS = t.phases
  const prefix = locale === 'en' ? '/en' : ''
  const [currentStep, setCurrentStep] = useState(0)
  const [done, setDone] = useState(false)
  const { markCompleted } = useUnitProgress()
  // Пройденное без входа — на сервер после логина (курсы с gates.auth: false).
  useProgressBackfill(outline)
  const router = useRouter()
  const topRef = useRef<HTMLDivElement>(null)
  const viewedUnitRef = useRef<string | null>(null)

  const [skin, setSkin] = useState<WorldSkin | null>(null)
  const [pack, setPack] = useState<SkinPack | null>(null)
  const [niche, setNiche] = useState<string | null>(null)
  const [outcome, setOutcome] = useState<string | null>(null)
  const [relational, setRelational] = useState<RelationalStyle | null>(null)

  const unitKey = `${moduleSlug}/${unitSlug}`
  // A hidden phase has no DOM node until the wizard switches steps.
  useEffect(() => {
    function followLink() {
      const step = phaseStep(window.location.hash)
      if (step !== null) setCurrentStep(step)
    }
    followLink()
    window.addEventListener('hashchange', followLink)
    return () => window.removeEventListener('hashchange', followLink)
  }, [unitKey])

  useEffect(() => {
    if (phaseStep(window.location.hash) === currentStep) {
      document.getElementById(`phase-${currentStep + 1}`)?.scrollIntoView()
    }
  }, [unitKey, currentStep])

  const { award, setMode, getMode, ready: shardsReady } = useShards()
  const chosenMode: Mode | undefined = getMode(unitKey)
  const { state: pacingState, logCompletion: logPacing } = usePacing()

  // Опоры компаньона по самопроверкам (lib/learn-prompt-fading.ts): store повторов живёт только в браузере,
  // поэтому до монтирования (SSR) — 'none'. Перечитываем на смене шага: ученик отвечает самопроверки по ходу юнита.
  const [checksSignal, setChecksSignal] = useState<FadeSignal>('none')
  useEffect(() => {
    setChecksSignal(fadeSignal(readStore(COURSE.progressKey), fadeModules(moduleSlug, outline ? Object.keys(outline) : [])))
  }, [moduleSlug, outline, currentStep])

  useEffect(() => {
    if (viewedUnitRef.current === unitKey) return
    viewedUnitRef.current = unitKey
    void reportUnitViewed({ course: COURSE.progressKey, moduleSlug, unitSlug })
  }, [moduleSlug, unitKey, unitSlug])

  // Dopamine-break (pattern-interrupt) trigger state — session-scoped, in-memory.
  const breaks = resolveBreaks(locale)
  const [breaksShown, setBreaksShown] = useState(0)
  const [lastBreakStep, setLastBreakStep] = useState(-Infinity)
  const [pendingBreak, setPendingBreak] = useState<ResolvedBreak | null>(null)

  function restModeNow(): boolean {
    const today = localDate()
    return (
      todayCount(pacingState, today) >= REST_DAILY ||
      currentStreak(pacingState, today) >= REST_STREAK ||
      recentDowngrade(pacingState)
    )
  }

  useEffect(() => {
    fetch('/api/intake/me', { credentials: 'include' })
      .then(r => r.ok ? r.json() : null)
      .then(async p => {
        if (!p?.world_skin) return
        setSkin(p.world_skin as WorldSkin)
        setNiche(p.niche ?? null)
        try { setRelational(p.relational_style ? JSON.parse(p.relational_style) : null) } catch { setRelational(null) }
        try {
          const ans = typeof p.answers === 'string' ? JSON.parse(p.answers) : p.answers
          const f3 = ans?.F3
          setOutcome(typeof f3 === 'string' ? f3 : null)
        } catch { setOutcome(null) }
        try {
          const mod = await import(`@pack/skins/${p.world_skin}.json`)
          setPack(mod.default as SkinPack)
        } catch { setPack(null) }
      })
      .catch(() => {})
  }, [])

  const framing = getUnitFraming(pack, moduleSlug, unitSlug)
  const mentor = skin ? SKINS_META[skin]?.mentor : undefined
  const accent = skin ? (SKINS_META[skin]?.accent ?? 'var(--text-accent)') : 'var(--text-accent)'
  const suggestedMode = suggestModeFromCalibration(pacingState.lastCalibration?.rating) ?? undefined
  const challengeTier = chosenMode ? MODE[chosenMode].challengeTier : 'task'
  const hintVisible = chosenMode ? MODE[chosenMode].hintVisible : true
  const appliedChallenge = getAppliedChallenge({ niche, outcome }, moduleSlug, challengeTier, locale)

  const skinMeta = skin ? SKINS_META[skin] : undefined
  const learnInput = {
    locale,
    moduleTitle,
    unitIndex,
    totalUnits,
    skinName: skinMeta?.displayName[locale] ?? null,
    mentorName: skinMeta?.mentor?.name[locale] ?? null,
    niche,
    outcome,
    mode: chosenMode ?? null,
    appliedChallenge: appliedChallenge ?? null,
    relational,
    reference,
    fadeSignal: checksSignal,
  }
  const learnPrompt = buildLearnPrompt(learnInput)
  const learnBootstrap = buildBootstrapDeepLink(learnInput)
  const practiceInput = { ...learnInput, studyMode: 'practice' as const }
  const practicePrompt = buildLearnPrompt(practiceInput)
  const practiceBootstrap = buildBootstrapDeepLink(practiceInput)

  function scrollToTop() {
    topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  function advanceStep() {
    setCurrentStep(s => Math.min(s + 1, TOTAL_STEPS - 1))
    scrollToTop()
  }

  function handleNext() {
    const decision = shouldBreak({
      availableCount: breaks.length,
      currentStep,
      stepsSinceLastBreak: currentStep - lastBreakStep,
      breaksShownThisSession: breaksShown,
      restMode: restModeNow(),
    })
    if (decision) {
      setPendingBreak(breaks[breaksShown % breaks.length])
      return // hold the step; advance after the learner taps continue
    }
    advanceStep()
  }

  function dismissBreak() {
    setBreaksShown(n => n + 1)
    setLastBreakStep(currentStep)
    setPendingBreak(null)
    advanceStep()
  }

  function handleBack() {
    setCurrentStep(s => Math.max(s - 1, 0))
    scrollToTop()
  }

  function handleComplete() {
    markCompleted(moduleSlug, unitSlug)
    void reportUnitCompleted({ course: COURSE.progressKey, moduleSlug, unitSlug, outline })
    if (chosenMode) award(unitKey, chosenMode)
    logPacing(unitKey, chosenMode ?? 'commander')
    setDone(true)
  }

  function handleNextUnit() {
    if (nextUnitSlug) {
      router.push(`${prefix}/lessons/${moduleSlug}/${nextUnitSlug}/`)
    } else {
      router.push(`${prefix}/lessons/${moduleSlug}/`)
    }
  }

  return (
    <UnitWizardContext.Provider value={{ currentStep, totalSteps: TOTAL_STEPS, locale }}>
      <BreakInterstitial activity={pendingBreak} onContinue={dismissBreak} />
      {/* Module + unit breadcrumb */}
      <div ref={topRef} style={{
        scrollMarginTop: '4rem',
        marginBottom: '0.5rem',
        fontFamily: 'var(--font-mono)',
        fontSize: 'var(--text-xs)',
        color: 'var(--text-secondary)',
      }}>
        {moduleTitle} · {t.unit(unitIndex + 1, totalUnits)}
      </div>

      {RPG && <IntroCard page="unit" locale={locale} accent={accent} />}

      {RPG && shardsReady && !done && !chosenMode && (
        <ModeSelector
          locale={locale}
          accent={accent}
          selected={chosenMode}
          onSelect={(m) => setMode(unitKey, m)}
          helpId="wizard-modes"
          suggested={suggestedMode}
        />
      )}

      {RPG && currentStep === 0 && framing?.intro && (
        <div style={{
          borderLeft: '3px solid var(--text-accent)',
          background: 'var(--bg-surface)',
          borderRadius: 8,
          padding: '0.9rem 1.1rem',
          margin: '0 0 1.5rem',
          fontStyle: 'italic',
          color: 'var(--text-primary)',
        }}>
          {framing.intro[locale]}
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '0.25rem' }}>
        <HelpTip id="wizard-phases" locale={locale} align="right" />
      </div>
      {/* Phase progress bar */}
      <div style={{ display: 'flex', gap: '6px', marginBottom: '2rem' }}>
        {PHASE_LABELS.map((label, i) => (
          <div key={i} style={{ flex: 1 }}>
            <div style={{
              height: '3px',
              background: i <= currentStep ? PHASE_COLORS[i] : 'var(--border-color)',
              borderRadius: '2px',
              marginBottom: '5px',
              transition: 'background 0.2s',
            }} />
            <div style={{
              fontFamily: 'var(--font-mono)',
              fontSize: 'var(--text-xs)',
              color: i === currentStep ? PHASE_COLORS[i] : 'var(--text-secondary)',
              opacity: i > currentStep ? 0.4 : 1,
              transition: 'opacity 0.2s',
            }}>
              {label}
            </div>
          </div>
        ))}
      </div>

      {/* Phase content (controlled by UnitWizardContext) */}
      <div style={{ minHeight: '40vh' }}>
        {children}
        {currentStep === 3 && (
          <>
            {RPG && appliedChallenge && (
              <div style={{
                marginTop: '1.5rem',
                background: 'var(--bg-surface)',
                border: '1px dashed var(--text-accent)',
                borderRadius: 10,
                padding: '0.9rem 1.1rem',
              }}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--text-xs)', color: 'var(--text-accent)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.35rem' }}>
                  {t.appliedChallenge}
                </div>
                <div style={{ fontSize: '0.92rem' }}>{appliedChallenge}</div>
              </div>
            )}
            {RPG && hintVisible && framing?.mentorHint && mentor && (
              <div style={{
                display: 'flex',
                gap: '0.6rem',
                alignItems: 'flex-start',
                marginTop: '1.5rem',
                background: 'var(--bg-surface)',
                border: '1px solid var(--border-color)',
                borderRadius: 10,
                padding: '0.9rem 1.1rem',
              }}>
                <span aria-hidden="true" style={{ fontSize: '1.3rem', lineHeight: 1 }}>{mentor.glyph}</span>
                <div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--text-xs)', color: 'var(--text-accent)' }}>{mentor.name[locale]}</div>
                  <div style={{ fontSize: '0.9rem' }}>«{framing.mentorHint[locale]}»</div>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {RPG && done && framing?.outro && (
        <div style={{
          borderLeft: '3px solid var(--text-accent)',
          background: 'var(--bg-surface)',
          borderRadius: 8,
          padding: '0.9rem 1.1rem',
          marginTop: '2rem',
          fontStyle: 'italic',
          color: 'var(--text-primary)',
        }}>
          {framing.outro[locale]}
        </div>
      )}

      {RPG && done && chosenMode && (
        <CycleComplete
          mode={chosenMode}
          locale={locale}
          accent={accent}
        />
      )}

      <UnclearFeedback key={`${unitKey}:${currentStep}`} lesson={unitKey} phase={currentStep + 1} locale={locale} />

      {/* Actions */}
      <div style={{
        marginTop: '2.5rem',
        paddingTop: '1.5rem',
        borderTop: '1px solid var(--border-color)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: '1rem',
      }}>
        {!done && currentStep > 0 ? (
          <button
            onClick={handleBack}
            style={{
              padding: '0.75rem 1.25rem',
              background: 'transparent',
              border: '1px solid var(--border-color)',
              color: 'var(--text-secondary)',
              fontFamily: 'var(--font-mono)',
              fontSize: '0.8rem',
              borderRadius: 'var(--radius)',
              cursor: 'pointer',
            }}
          >
            {t.back}
          </button>
        ) : <span />}
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
        {done ? (
          <>
            <span style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '0.8rem',
              color: 'var(--text-accent)',
            }}>
              {t.done}
            </span>
            <button
              onClick={handleNextUnit}
              style={{
                padding: '0.75rem 1.5rem',
                background: 'var(--text-accent)',
                color: 'var(--text-on-accent)',
                fontWeight: 700,
                fontFamily: 'var(--font-mono)',
                fontSize: '0.8rem',
                border: 'none',
                borderRadius: 'var(--radius)',
                cursor: 'pointer',
              }}
            >
              {nextUnitSlug ? t.nextUnit : t.moduleComplete}
            </button>
          </>
        ) : currentStep < TOTAL_STEPS - 1 ? (
          <button
            onClick={handleNext}
            style={{
              padding: '0.75rem 1.5rem',
              background: PHASE_COLORS[currentStep],
              color: 'var(--text-on-accent)',
              fontWeight: 700,
              fontFamily: 'var(--font-mono)',
              fontSize: '0.8rem',
              border: 'none',
              borderRadius: 'var(--radius)',
              cursor: 'pointer',
            }}
          >
            {t.next}
          </button>
        ) : (
          <button
            onClick={handleComplete}
            style={{
              padding: '0.75rem 1.5rem',
              background: 'transparent',
              border: '1px solid var(--text-accent)',
              color: 'var(--text-accent)',
              fontFamily: 'var(--font-mono)',
              fontSize: '0.8rem',
              borderRadius: 'var(--radius)',
              cursor: 'pointer',
            }}
          >
            {t.complete}
          </button>
        )}
        </div>
      </div>

      <LearnWithAI
        prompt={learnPrompt}
        bootstrap={learnBootstrap}
        practice={{ prompt: practicePrompt, bootstrap: practiceBootstrap }}
        locale={locale}
      />
      <LearnWithAIDock prompt={learnPrompt} bootstrap={learnBootstrap} locale={locale} />
    </UnitWizardContext.Provider>
  )
}
