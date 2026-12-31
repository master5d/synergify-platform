import { fileURLToPath } from 'node:url'
import { unitReviews } from './review-status.mjs'

const packs = fileURLToPath(new URL('../packs/', import.meta.url))
const drafts = [...unitReviews(packs)].filter(unit => unit.review === 'draft')

console.log(`Ждёт вычитки: ${drafts.length}`)
for (const { id } of drafts) console.log(id)
