import { getDictionary, type Locale } from '../lib/dictionaries'
import { shellPath } from '../lib/paths'
import { LanguageSwitch } from './language-switch'

export function AcademyHeader({ locale, path }: { locale: Locale; path?: string }) {
  const { fullName, nav } = getDictionary(locale).academy
  const home = shellPath(locale, '')
  const sectionBase = path ? home : ''

  return (
    <header className="academy-header a-invert" lang={locale}>
      <div className="home-width home-header">
        <a className="home-name" href={home}>{fullName}</a>
        <nav>
          <a href={`${sectionBase}#path`}>{nav.path}</a>
          <a href={`${sectionBase}#masters`}>{nav.masters}</a>
          <a href={`${sectionBase}#rules`}>{nav.rules}</a>
          <LanguageSwitch locale={locale} path={path ?? home} label={nav.language} />
        </nav>
      </div>
    </header>
  )
}
