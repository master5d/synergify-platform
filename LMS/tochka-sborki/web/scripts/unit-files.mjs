import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

export function* unitFiles(packs, locale) {
  const directories = path => readdirSync(path, { withFileTypes: true })
    .filter(entry => entry.isDirectory()).map(entry => entry.name).sort()

  for (const pack of directories(packs)) {
    if (pack.startsWith('_')) continue
    const content = join(packs, pack, 'content')
    const localized = join(content, locale)
    if (!existsSync(localized)) continue
    for (const module of directories(localized)) {
      const meta = join(localized, module, '_meta.json')
      if (!existsSync(meta)) continue
      const { units } = JSON.parse(readFileSync(meta, 'utf8'))
      for (const { slug } of units) {
        const relative = join(module, slug + '.mdx')
        yield {
          id: [pack, module, slug].join('/'),
          file: join(localized, relative),
          content,
          relative,
        }
      }
    }
  }
}
