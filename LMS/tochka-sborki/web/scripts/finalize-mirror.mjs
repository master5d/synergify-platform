// Постобработка экспорта зеркала (COURSE_MIRROR=1); без флага — no-op, основная сборка не меняется.
// sitemap.xml: app/sitemap.ts в зеркале отдаёт пустой список, но Next всё равно пишет файл — удаляем.
import { existsSync, rmSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

if (process.env.COURSE_MIRROR !== '1') process.exit(0)

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'out')
if (!existsSync(OUT)) { console.error('finalize-mirror: out/ не найден — сначала next build'); process.exit(1) }

const sitemap = join(OUT, 'sitemap.xml')
if (existsSync(sitemap)) rmSync(sitemap)
console.log('finalize-mirror: sitemap.xml убран')
