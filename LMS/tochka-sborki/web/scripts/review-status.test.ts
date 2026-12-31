import { fileURLToPath } from 'node:url'
import { expect, it } from 'vitest'
import { unitReview, unitReviews } from './review-status.mjs'

it('requires an explicit review status on every registered unit in both locales', () => {
  const packs = fileURLToPath(new URL('../packs/', import.meta.url))
  const reviews = [...unitReviews(packs)]
  expect(reviews.some(unit => unit.id.endsWith('[ru]'))).toBe(true)
  expect(reviews.some(unit => unit.id.endsWith('[en]'))).toBe(true)
})

it('rejects a missing or unknown status and accepts owner-read', () => {
  const id = 'example/module/unit [ru]'
  expect(() => unitReview('---\ntitle: Lesson\n---\nreview: draft\n', id)).toThrow(id)
  expect(() => unitReview('---\nreview: approved\n---\n', id)).toThrow(id)
  expect(unitReview('---\nreview: owner-read\n---\n', id)).toBe('owner-read')
})
