'use client'

import { usePathname } from 'next/navigation'
import { RUSSIAN_PREFIX, otherLocalePath } from '../lib/paths'

export function LanguageSwitch({ paths }: { paths: readonly string[] }) {
  const pathname = usePathname()
  const current = pathname.endsWith('/') ? pathname : `${pathname}/`
  if (!paths.includes(current)) return null

  const russian = pathname === RUSSIAN_PREFIX || pathname.startsWith(`${RUSSIAN_PREFIX}/`)
  const language = russian ? 'en' : 'ru'

  return (
    <a className="a-link" href={otherLocalePath(current)} lang={language} hrefLang={language}>
      {russian ? 'English' : 'Русский'}
    </a>
  )
}
