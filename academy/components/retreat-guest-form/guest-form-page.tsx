import { shellPath } from '../../lib/paths'
import type { ReactNode } from 'react'
import type { Locale } from '../../lib/dictionaries'
import { RetreatGuestForm } from './retreat-guest-form'
import { GF_UI } from './ui'

// Текст/ссылки на бумаге — бронза (золото на светлом = 1.7:1)
const GOLD = 'var(--accent-ink)'

/** Страница инструмента: воздух, mono-микролейбл, обратная ссылка — как у калькулятора, таймлайна и меню. */
export function GuestFormPage({ locale }: { locale: Locale }) {
  return <QuestionnairePage locale={locale} copy={GF_UI[locale]}><RetreatGuestForm locale={locale} /></QuestionnairePage>
}

export function QuestionnairePage({ locale, copy, children }: {
  locale: Locale
  copy: { eyebrow: string; h1: string; lead: string; backLabel: string }
  children: ReactNode
}) {
  const home = shellPath(locale, '')
  return (
    <main style={{ background: 'var(--bg-primary)', color: 'var(--text-body)', minHeight: '100vh' }}>
      <style>{`
        @media (max-width: 720px) {
          .gf-wrap { padding: 3.5rem 1.25rem 4rem !important; }
          .gf-wrap h1 { font-size: clamp(1.8rem, 8vw, 2.6rem) !important; }
        }
        @media print { .gf-noprint { display: none !important; } .gf-wrap { padding: 0 !important; } }
      `}</style>
      <section className="gf-wrap" style={{ maxWidth: '58rem', margin: '0 auto', padding: '6rem 2rem 5rem' }}>
        <p className="gf-noprint" style={{ fontFamily: 'var(--font-mono)', color: GOLD, textTransform: 'lowercase', letterSpacing: '0.25em', fontSize: 'var(--text-xs)', margin: 0 }}>
          {copy.eyebrow}
        </p>
        <h1 className="gf-noprint" style={{ fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: 'clamp(2.2rem, 5vw, 3.4rem)', letterSpacing: '-0.02em', margin: '1rem 0 0.75rem', color: 'var(--text-primary)' }}>
          {copy.h1}
        </h1>
        <p className="gf-noprint" style={{ color: 'var(--text-secondary)', lineHeight: 1.7, fontSize: 'var(--text-base)', margin: '0 0 2rem' }}>
          {copy.lead}
        </p>
        {children}
        <p className="gf-noprint" style={{ marginTop: '3rem' }}>
          <a href={home} style={{ color: GOLD, fontSize: 'var(--text-sm)' }}>{copy.backLabel}</a>
        </p>
      </section>
    </main>
  )
}
