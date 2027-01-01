'use client'

import { otherLocalePath } from '../lib/paths'
import type { Locale } from '../lib/registry'

export function LanguageSwitch({ locale, path, label }: { locale: Locale; path: string; label: string }) {
  const other = locale === 'en' ? 'ru' : 'en'
  const target = otherLocalePath(path)
  return (
    <a href={target} lang={other} hrefLang={other} onClick={(event) => {
      const { search, hash } = window.location
      event.currentTarget.href = target + search + hash
    }}>
      {label}
    </a>
  )
}
