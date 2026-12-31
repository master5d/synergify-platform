import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'

const packsDir = new URL('../../LMS/tochka-sborki/web/packs/', import.meta.url)
const packs = readdirSync(packsDir, { withFileTypes: true })
  .filter(entry => entry.isDirectory() && !entry.name.startsWith('_'))
  .map(entry => entry.name)
  .sort()

// Include only the unit slugs, grouped by pack and module. The worker serves
// every pack, independently of the web build's active pack.
const lessonOrder = {}
for (const pack of packs) {
  const contentDir = new URL(`${pack}/content/ru/`, packsDir)
  if (!existsSync(contentDir)) continue

  const modules = readdirSync(contentDir, { withFileTypes: true })
    .filter(entry => entry.isDirectory() && /^\d{2}-/.test(entry.name))
    .map(entry => entry.name)
    .sort()

  lessonOrder[pack] = Object.fromEntries(modules.map(module => {
    const meta = JSON.parse(readFileSync(new URL(`${module}/_meta.json`, contentDir), 'utf8'))
    return [module, meta.units.map(unit => unit.slug)]
  }))
}

writeFileSync(
  new URL('../src/lib/lesson-order.generated.json', import.meta.url),
  JSON.stringify(lessonOrder, null, 2) + '\n',
)
