import registry from '../../LMS/registry.json'
import { SITE } from './paths'

export type Locale = 'ru' | 'en'

interface Bi { ru: string; en: string }

export interface AcademyInfo { name: string; fullName: Bi; url: string | null }

export interface AcademyCourse {
  slug: string
  name: string
  tagline: string
  url: string
  status: 'live' | 'coming-soon'
}

export function getAcademy(): AcademyInfo {
  return { ...registry.academy, url: SITE }
}

// The shell moves first. Task 2 moves the course builds and their registry URLs.
const NEW_FOLDERS: Readonly<Partial<Record<string, string>>> = {
  'living-practice': 'silence',
  retreat: 'retreat',
  'one-to-one': 'one-to-one',
}

export function localizedCourseUrl(url: string, locale: Locale, academyUrl: string | null): string {
  if (!academyUrl || !url.startsWith(`${academyUrl.replace(/\/+$/, '')}/`)) return url
  const base = url.replace(/\/+$/, '')
  return locale === 'en' ? `${base}/en/` : `${base}/`
}

function courseAddress(course: (typeof registry.courses)[number], locale: Locale): string {
  const folder = NEW_FOLDERS[course.slug]
  return folder ? localizedCourseUrl(`${SITE}/${folder}/`, locale, SITE) : course.url
}

export function courseUrl(slug: string, locale: Locale): string {
  const course = registry.courses.find((entry) => entry.slug === slug)
  if (!course) throw new Error(`Unknown course: ${slug}`)
  return courseAddress(course, locale)
}

export function courseUrlPair(slug: string): Bi {
  return { en: courseUrl(slug, 'en'), ru: courseUrl(slug, 'ru') }
}

/** Localized course list, registry order, ALL statuses (live + coming-soon). */
export function getCourses(locale: Locale): AcademyCourse[] {
  return registry.courses.map((c) => ({
    slug: c.slug,
    name: c.name[locale],
    tagline: c.tagline[locale],
    url: courseAddress(c, locale),
    status: c.status as AcademyCourse['status'],
  }))
}
