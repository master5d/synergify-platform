import { getDictionary, type Locale } from '../../lib/dictionaries'
import { TOOL_ROUTES, shellPath } from '../../lib/paths'
import { getCourses } from '../../lib/registry'

export function ToolShelf({ locale }: { locale: Locale }) {
  const course = getCourses(locale).find(({ slug }) => slug === 'tochka-sborki')
  if (!course) throw new Error('Missing tochka-sborki in registry')
  // This separate site uses Russian at its root and English under its own prefix.
  const href = locale === 'en' ? new URL('en/', course.url).href : course.url
  return (
    <main className="tool-shelf" lang={locale}>
      <h1>{locale === 'en' ? 'Tools' : 'Инструменты'}</h1>
      <ul className="a-list">
        {Object.entries(TOOL_ROUTES).map(([name, label]) => (
          <li key={name}>
            <a className="a-link" href={shellPath(locale, `tools/${name}`)}>{label[locale]}</a>
          </li>
        ))}
        <li>
          <a className="a-link" href={shellPath(locale, 'trainers')}>{getDictionary(locale).academy.trainers.name}</a>
        </li>
        <li>
          <a className="a-link" href={href}>{course.name}</a>
          <p>{course.tagline}</p>
        </li>
      </ul>
      <a className="a-link" href={shellPath(locale, '')}>{locale === 'en' ? 'Home' : 'Главная'}</a>
    </main>
  )
}
