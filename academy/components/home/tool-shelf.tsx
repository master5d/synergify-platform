import { getDictionary, type Locale } from '../../lib/dictionaries'
import { EIDETICS_COURSE, isEideticsLive } from '../../lib/eidetics/course'
import { TOOL_ROUTES, shellPath } from '../../lib/paths'
import { getCourses } from '../../lib/registry'

const headings = {
  en: { retreats: 'For retreats', practice: 'For practice', learning: 'Learning with AI' },
  ru: { retreats: 'Для ретритов', practice: 'Для практики', learning: 'Учиться с ИИ' },
}

const { 'format-ladder': formatLadder, ...retreatTools } = TOOL_ROUTES

export function ToolShelf({ locale }: { locale: Locale }) {
  const course = getCourses(locale).find(({ slug }) => slug === 'tochka-sborki')
  if (!course) throw new Error('Missing tochka-sborki in registry')
  // This separate site uses Russian at its root and English under its own prefix.
  const href = locale === 'en' ? new URL('en/', course.url).href : course.url
  const title = headings[locale]
  return (
    <main className="tool-shelf" lang={locale}>
      <h1>{locale === 'en' ? 'Tools' : 'Инструменты'}</h1>
      <h2>{title.retreats}</h2>
      <ul className="a-list">
        {Object.entries(retreatTools).map(([name, label]) => (
          <li key={name}>
            <a className="a-link" href={shellPath(locale, `tools/${name}`)}>{label[locale]}</a>
          </li>
        ))}
      </ul>
      <h2>{title.practice}</h2>
      <ul className="a-list">
        <li>
          <a className="a-link" href={shellPath(locale, 'trainers')}>{getDictionary(locale).academy.trainers.name}</a>
        </li>
        {isEideticsLive() && (
          <li>
            <a className="a-link" href={shellPath(locale, 'trainers/eidetics')}>{EIDETICS_COURSE.title[locale]}</a>
          </li>
        )}
        <li>
          <a className="a-link" href={shellPath(locale, 'tools/format-ladder')}>{formatLadder[locale]}</a>
        </li>
      </ul>
      <h2>{title.learning}</h2>
      <ul className="a-list">
        <li>
          <a className="a-link" href={href}>{course.name}</a>
          <p>{course.tagline}</p>
        </li>
      </ul>
      <a className="a-link" href={shellPath(locale, '')}>{locale === 'en' ? 'Home' : 'Главная'}</a>
    </main>
  )
}
