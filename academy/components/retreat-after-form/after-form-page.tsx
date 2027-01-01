import { shellPath } from '../../lib/paths'
import type { Locale } from '../../lib/dictionaries'
import { FORM_PATH } from '../../lib/retreat-guest-form/form'
import { MENU_PATH } from '../../lib/retreat-menu/form'
import { PROGRAM_PATH } from '../../lib/retreat-program/form'
import { CALC_PATH, TIMELINE_PATH } from '../../lib/retreat-timeline/form'
import { QuestionnairePage } from '../retreat-guest-form/guest-form-page'
import { card, GOLD } from '../retreat-guest-form/styles'
import { RetreatAfterForm } from './retreat-after-form'
import { AFTER_UI } from './ui'

export function AfterFormPage({ locale }: { locale: Locale }) {
  const t = AFTER_UI[locale]
  const links = [
    { href: FORM_PATH, label: t.guestForm },
    { href: TIMELINE_PATH, label: t.timeline },
    { href: MENU_PATH, label: t.menu },
    { href: CALC_PATH, label: t.calc },
    { href: PROGRAM_PATH, label: t.program },
  ]
  return (
    <QuestionnairePage locale={locale} copy={t}>
      <nav className="gf-noprint" style={{ ...card, display: 'flex', flexWrap: 'wrap', gap: '0.5rem 1rem', fontSize: 'var(--text-sm)' }}>
        {links.map(({ href, label }) => <a key={href} href={shellPath(locale, href)} style={{ color: GOLD }}>{label} →</a>)}
      </nav>
      <RetreatAfterForm locale={locale} />
    </QuestionnairePage>
  )
}
