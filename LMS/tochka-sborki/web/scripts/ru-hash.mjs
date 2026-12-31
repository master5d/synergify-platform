import { createHash } from 'node:crypto'
import { join } from 'node:path'
import matter from 'gray-matter'
import { normalizeEol, withoutReview, withoutRuHash } from '../lib/lesson-views/extract.ts'
import { unitFiles } from './unit-files.mjs'

const header = /^(---(\r?\n)(?:[\s\S]*?\r?\n)?)(---(?=\r?\n|$))/

export function ruHash(mdx) {
  return 'sha256:' + createHash('sha256').update(normalizeEol(withoutReview(mdx))).digest('hex')
}

export function stampRuHash(ru, en) {
  const source = withoutRuHash(en)
  if (!header.test(source)) throw new Error('EN unit is missing frontmatter')
  return source.replace(header, (_, opening, eol, closing) =>
    opening + 'ru_hash: "' + ruHash(ru) + '"' + eol + closing)
}

export function warnIfStale(ru, en, id) {
  if (matter(en).data.ru_hash !== ruHash(ru)) {
    console.warn('ru_hash: ' + id + ' — проверь перевод по текущему RU-юниту')
  }
}

export function* translationUnits(packs) {
  for (const { id, file, content, relative } of unitFiles(packs, 'en')) {
    yield { id, ru: join(content, 'ru', relative), en: file }
  }
}
