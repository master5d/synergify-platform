import { otherLocalePath } from '../lib/paths'
import type { Locale } from '../lib/registry'

export function LanguageSwitch({ locale, path, label }: { locale: Locale; path: string; label: string }) {
  const other = locale === 'en' ? 'ru' : 'en'
  return <a href={otherLocalePath(path)} lang={other} hrefLang={other}>{label}</a>
}
