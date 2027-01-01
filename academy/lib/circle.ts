import config from '../../LMS/circle.json'
import { getDictionary, type Locale } from './dictionaries'

type Circle = { startsAt: string | null; durationMinutes: number }
export const nextCircle: Circle = config

export function circleEndsAt({ startsAt, durationMinutes }: Circle): number | null {
  if (!startsAt || !Number.isFinite(durationMinutes) || durationMinutes <= 0) return null
  const iso = /^(\d{4}-\d{2}-\d{2})T(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})$/
  const match = iso.exec(startsAt)
  const start = Date.parse(startsAt)
  if (!match || !Number.isFinite(start)) return null
  // Date.parse rolls impossible days into the following month.
  if (new Date(match[1]).toISOString().slice(0, 10) !== match[1]) return null
  return start + durationMinutes * 60_000
}

export function circleDate(circle: Circle, locale: Locale, now: number, timeZone?: string): string {
  const end = circleEndsAt(circle)
  if (end === null || end <= now || !circle.startsAt) return getDictionary(locale).academy.circle.noDate
  return new Intl.DateTimeFormat(locale, {
    year: 'numeric', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit',
    timeZone, timeZoneName: 'long',
  }).format(new Date(circle.startsAt))
}
