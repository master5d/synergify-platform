import { TOOL_ROUTES, shellPath } from '../lib/paths'
import type { Locale } from '../lib/registry'

export function ToolsPage({ locale }: { locale: Locale }) {
  return (
    <main style={{ maxWidth: '46rem', margin: '0 auto', padding: '4rem 1.25rem' }}>
      <h1 style={{ fontSize: 'clamp(2.5rem, 8vw, 3.5rem)', marginBottom: '1.5rem' }}>
        {locale === 'en' ? 'Tools' : 'Инструменты'}
      </h1>
      <ul className="a-list">
        {Object.entries(TOOL_ROUTES).map(([name, label]) => (
          <li key={name}>
            <a className="a-link" href={shellPath(locale, `tools/${name}`)}>{label[locale]}</a>
          </li>
        ))}
      </ul>
      <p style={{ marginTop: '2rem' }}>
        <a className="a-link" href={shellPath(locale, '')}>{locale === 'en' ? 'Home' : 'Главная'}</a>
      </p>
    </main>
  )
}
