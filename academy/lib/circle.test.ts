import { expect, it } from 'vitest'
import { circleDate } from './circle'

const now = Date.parse('2030-01-01T00:00:00Z')

it('no date, a broken date and a past date all say the date comes by letter', () => {
  for (const startsAt of [
    null, 'invalid', '2030-02-30T12:00:00Z', '2030-02-01T12:00',
    '2029-12-31T20:00:00-03:00', '2029-01-01T00:00Z',
  ]) {
    const circle = { startsAt, durationMinutes: 60 }
    expect(circleDate(circle, 'en', now)).toBe('The date comes by letter.')
    expect(circleDate(circle, 'ru', now)).toBe('Дата придёт письмом.')
  }
})

it('a future circle is shown in the time zone of the visitor', () => {
  const circle = { startsAt: '2030-01-01T04:30:00+03:00', durationMinutes: 60 }
  const west = circleDate(circle, 'en', now, 'America/Los_Angeles')
  expect(west).toMatch(/December 31, 2029.*5:30\s?PM.*Pacific Standard Time/)
  expect(circleDate(circle, 'ru', now, 'Asia/Tokyo')).toMatch(/1 января 2030.*10:30/)
})

it('switches to the letter exactly at the start', () => {
  const circle = { startsAt: '2029-12-31T23:30Z', durationMinutes: 60 }
  const start = Date.parse(circle.startsAt)
  expect(circleDate(circle, 'en', start - 1, 'UTC')).toContain('11:30')
  expect(circleDate(circle, 'en', start, 'UTC')).toBe('The date comes by letter.')
  expect(circleDate(circle, 'ru', now, 'UTC')).toBe('Дата придёт письмом.')
  expect(circleDate(circle, 'en', now + 30 * 60_000, 'UTC')).toBe('The date comes by letter.')
})
