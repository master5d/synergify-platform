import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import matter from 'gray-matter'
import { normalizeEol, withoutRuHash } from '../lib/lesson-views/extract.ts'

export function ruHash(mdx) {
  return 'sha256:' + createHash('sha256').update(normalizeEol(mdx)).digest('hex')
}

export function stampRuHash(ru, en) {
  const header = /^(---(\r?\n)(?:[\s\S]*?\r?\n)?)(---(?=\r?\n|$))/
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
  for (const pack of readdirSync(packs, { withFileTypes: true })) {
    if (!pack.isDirectory() || pack.name === '_active') continue
    const root = join(packs, pack.name, 'content')
    const en = join(root, 'en')
    if (!existsSync(en)) continue
    for (const module of readdirSync(en, { withFileTypes: true })) {
      if (!module.isDirectory()) continue
      const meta = join(en, module.name, '_meta.json')
      if (!existsSync(meta)) continue
      const { units } = JSON.parse(readFileSync(meta, 'utf8'))
      for (const { slug } of units) {
        const relative = join(module.name, slug + '.mdx')
        yield {
          id: [pack.name, module.name, slug].join('/'),
          ru: join(root, 'ru', relative),
          en: join(en, relative),
        }
      }
    }
  }
}
