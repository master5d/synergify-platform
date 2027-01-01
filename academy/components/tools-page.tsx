import { TOOL_ROUTES, shellPath } from '../lib/paths'
import type { Locale } from '../lib/registry'

export function ToolsPage({ locale }: { locale: Locale }) {
  return (
    <main style={{ maxWidth: '46rem', margin: '0 auto', padding: '4rem 1.25rem' }}>
      <h1>{locale === 'en' ? 'Tools' : 'Инструменты'}</h1>
      <ul>
        {Object.entries(TOOL_ROUTES).map(([name, label]) => (
          <li key={name}>
            <a className="a-link" href={shellPath(locale, `tools/${name}`)}>{label[locale]}</a>
          </li>
        ))}
      </ul>
      <p><a className="a-link" href={shellPath(locale, '')}>{locale === 'en' ? 'Home' : 'Главная'}</a></p>
    </main>
  )
}
