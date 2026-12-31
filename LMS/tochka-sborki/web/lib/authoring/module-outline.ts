// lib/authoring/module-outline.ts
// Ф2 S1 «module-pack wizard»: типизированный контракт МОДУЛЯ, который гостевой
// мастер (пример: Наташа — модуль астрологии) авторит внутри существующего курса.
// Pure-валидатор, no I/O; список занятых модульных каталогов приносит caller.
import type { Bi } from '@/lib/course'
import { lintDehustle } from './dehustle'
import { outlineFindings } from './outline-findings'

export interface ModuleAuthor { name: string; contact?: string }
export interface ModuleUnitOutline { slug: string; title: Bi; objective: Bi }

export interface ModuleOutline {
  /** NN-kebab, как каталоги контента: 02-astrologia-vnutrennego-neba */
  slug: string
  author: ModuleAuthor
  title: Bi
  description: Bi
  /** 1..8 юнитов */
  units: ModuleUnitOutline[]
}

const MODULE_SLUG = /^\d{2}-[a-z0-9-]+$/
const UNIT_SLUG = /^u\d+-[a-z0-9-]+$/
const MAX_UNITS = 8

function biComplete(b: Bi | undefined | null): boolean {
  return !!b && typeof b.ru === 'string' && b.ru.trim().length > 0
    && typeof b.en === 'string' && b.en.trim().length > 0
}

/** Возвращает [] когда outline валиден, иначе ошибки с местом в JSON.
 *  existingModuleDirs — имена модульных каталогов content/ru/ целевого pack'а. */
export function validateModuleOutline(
  o: ModuleOutline, existingModuleDirs: string[], file = '<module-outline>', source = JSON.stringify(o, null, 2),
) {
  const { findings, add } = outlineFindings(file, source)
  if (!o || typeof o !== 'object' || Array.isArray(o)) {
    add([], 'module', 'module must be an object')
    return findings
  }

  if (typeof o.slug !== 'string' || !MODULE_SLUG.test(o.slug)) {
    add(['slug'], 'module-slug', `module slug "${o.slug}" must match NN-slug (e.g. 02-astrologia)`)
  } else {
    const nn = o.slug.slice(0, 2)
    const taken = existingModuleDirs.find(d => d.slice(0, 2) === nn)
    if (taken) add(['slug'], 'module-number-taken', `module number ${nn} is already taken by "${taken}" — pick a free NN`)
  }

  if (!o.author || typeof o.author.name !== 'string' || o.author.name.trim().length === 0) {
    add(['author', 'name'], 'author-name', 'author.name must be a non-empty string')
  }
  if (o.author && o.author.contact !== undefined && typeof o.author.contact !== 'string') {
    add(['author', 'contact'], 'author-contact', 'author.contact, when present, must be a string')
  }
  if (!biComplete(o.title)) add(['title'], 'module-title', 'module title must be non-empty in ru and en')
  if (!biComplete(o.description)) add(['description'], 'module-description', 'module description must be non-empty in ru and en')
  const units = Array.isArray(o.units) ? o.units : []
  if (units.length === 0) add(['units'], 'module-units', 'module must have at least one unit')
  if (units.length > MAX_UNITS) add(['units'], 'module-units', `module must have at most ${MAX_UNITS} units`)

  const unitSlugs = new Set<string>()
  for (const [i, u] of units.entries()) {
    const path = ['units', i]
    if (!u || typeof u !== 'object' || Array.isArray(u)) {
      add(path, 'unit', 'unit must be an object')
      continue
    }
    if (typeof u.slug !== 'string' || !UNIT_SLUG.test(u.slug)) add([...path, 'slug'], 'unit-slug', `unit slug "${u.slug}" must match uN-slug (e.g. u1-intro)`)
    if (unitSlugs.has(u.slug)) add([...path, 'slug'], 'duplicate-unit-slug', `duplicate unit slug "${u.slug}"`)
    unitSlugs.add(u.slug)
    if (!biComplete(u.title)) add([...path, 'title'], 'unit-title', `unit "${u.slug}" title must be non-empty in ru and en`)
    if (!biComplete(u.objective)) add([...path, 'objective'], 'unit-objective', `unit "${u.slug}" objective must be non-empty in ru and en`)
  }

  // Report distinct banned terms at their first field in the outline.
  const hits = new Set<string>()
  const scan = (s: Bi | undefined, path: (string | number)[]) => {
    for (const locale of ['ru', 'en'] as const) {
      const prose = s?.[locale]
      if (typeof prose !== 'string') continue
      for (const term of lintDehustle(prose)) {
        if (hits.has(term)) continue
        hits.add(term)
        add([...path, locale], 'de-hustle', `de-hustle: banned term "${term}"`)
      }
    }
  }
  scan(o.title, ['title'])
  scan(o.description, ['description'])
  units.forEach((u, i) => {
    scan(u?.title, ['units', i, 'title'])
    scan(u?.objective, ['units', i, 'objective'])
  })
  return findings
}
