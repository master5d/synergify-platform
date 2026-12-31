import { readFileSync } from 'node:fs'
import matter from 'gray-matter'
import { unitFiles } from './unit-files.mjs'

export function unitReview(mdx, id) {
  const { review } = matter(mdx).data
  if (review !== 'draft' && review !== 'owner-read') {
    throw new Error(`${id}: требуется review: draft | owner-read`)
  }
  return review
}

export function* unitReviews(packs) {
  for (const locale of ['ru', 'en']) {
    for (const { id, file } of unitFiles(packs, locale)) {
      const label = `${id} [${locale}]`
      yield { id: label, review: unitReview(readFileSync(file, 'utf8'), label) }
    }
  }
}
