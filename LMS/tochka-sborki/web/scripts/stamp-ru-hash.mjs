import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import matter from 'gray-matter'
import { stampRuHash, translationUnits } from './ru-hash.mjs'

const [target] = process.argv.slice(2)
const packs = fileURLToPath(new URL('../packs/', import.meta.url))
const units = [...translationUnits(packs)].filter(unit => !target || unit.id === target)
if (!units.length || process.argv.length > 3) {
  console.error('Usage: node scripts/stamp-ru-hash.mjs [<pack>/<module>/<unit>]')
  process.exit(1)
}

let written = 0
for (const unit of units) {
  const en = readFileSync(unit.en, 'utf8')
  if (!target && matter(en).data.ru_hash !== undefined) continue
  const stamped = stampRuHash(readFileSync(unit.ru, 'utf8'), en)
  if (stamped === en) continue
  writeFileSync(unit.en, stamped, 'utf8')
  written++
}
console.log('ru_hash: updated ' + written + ' of ' + units.length + ' EN units')
