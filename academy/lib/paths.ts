import type { Locale } from './registry'

export const SITE = 'https://synergify.com'
export const RUSSIAN_PREFIX = '/ru'

export const TOOL_ROUTES = {
  'guest-form': { en: 'Retreat guest form', ru: 'Анкета гостя ретрита' },
  'after-form': { en: 'Post-retreat form', ru: 'Анкета после ретрита' },
  booklet: { en: 'Retreat booklet', ru: 'Буклет ретрита' },
  menu: { en: 'Retreat menu generator', ru: 'Генератор меню ретрита' },
  'venue-year': { en: 'Retreat venue year', ru: 'Год площадки ретритов' },
  'retreat-calculator': { en: 'Retreat calculator', ru: 'Калькулятор ретрита' },
  program: { en: 'Retreat program builder', ru: 'Конструктор программы ретрита' },
  landing: { en: 'Retreat landing page', ru: 'Лендинг ретрита' },
  'format-ladder': { en: 'Format ladder', ru: 'Лесенка форматов' },
  regions: { en: 'Retreat regions', ru: 'Регионы для ретритов' },
  timeline: { en: 'Retreat timeline', ru: 'Таймлайн ретрита' },
} satisfies Record<string, Record<Locale, string>>

export function shellPath(locale: Locale, name: string): string {
  const route = name.replace(/^\/+|\/+$/g, '')
  const prefix = locale === 'ru' ? RUSSIAN_PREFIX : ''
  return route ? `${prefix}/${route}/` : `${prefix}/`
}

export function shellUrl(locale: Locale, name: string): string {
  return SITE + shellPath(locale, name)
}

export function otherLocalePath(path: string): string {
  const suffixAt = path.search(/[?#]/)
  const pathname = suffixAt < 0 ? path : path.slice(0, suffixAt)
  const suffix = suffixAt < 0 ? '' : path.slice(suffixAt)
  const russian = pathname === RUSSIAN_PREFIX || pathname.startsWith(`${RUSSIAN_PREFIX}/`)
  return shellPath(russian ? 'en' : 'ru', russian ? pathname.slice(RUSSIAN_PREFIX.length) : pathname) + suffix
}
