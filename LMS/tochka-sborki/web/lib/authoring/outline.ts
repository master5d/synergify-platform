// lib/authoring/outline.ts
// Typed course-outline contract + a pure validator. The deterministic spine the
// AI authoring stages (research/draft/review) later write into. No I/O.
import type { Bi } from '@/lib/course'
import { outlineFindings } from './outline-findings'

export interface UnitOutline { slug: string; title: Bi; objective: Bi }
export interface ModuleOutline { slug: string; title: Bi; description: Bi; level: number; units: UnitOutline[] }
export interface CourseOutline { name: Bi; modules: ModuleOutline[] }

const MODULE_SLUG = /^\d{2}-[a-z0-9-]+$/
const UNIT_SLUG = /^u\d+-[a-z0-9-]+$/

function biComplete(b: Bi | undefined | null): boolean {
  return !!b && typeof b.ru === 'string' && b.ru.trim().length > 0
    && typeof b.en === 'string' && b.en.trim().length > 0
}

/** For in-memory outlines the location refers to their pretty-printed JSON. */
export function validateOutline(o: CourseOutline, file = '<outline>', source = JSON.stringify(o, null, 2)) {
  const { findings, add } = outlineFindings(file, source)
  if (!biComplete(o.name)) add(['name'], 'course-name', 'course name must be non-empty in ru and en')
  if (!Array.isArray(o.modules) || o.modules.length === 0) {
    add(['modules'], 'course-modules', 'course must have at least one module')
    return findings
  }

  const moduleSlugs = new Set<string>()
  for (const [mi, m] of o.modules.entries()) {
    const path = ['modules', mi]
    if (!m || typeof m !== 'object' || Array.isArray(m)) {
      add(path, 'module', 'module must be an object')
      continue
    }
    if (!MODULE_SLUG.test(m.slug)) add([...path, 'slug'], 'module-slug', `module slug "${m.slug}" must match NN-slug (e.g. 01-intro)`)
    if (moduleSlugs.has(m.slug)) add([...path, 'slug'], 'duplicate-module-slug', `duplicate module slug "${m.slug}"`)
    moduleSlugs.add(m.slug)
    if (!Number.isInteger(m.level) || m.level < 1) add([...path, 'level'], 'module-level', `module "${m.slug}" level must be an integer >= 1`)
    if (!biComplete(m.title)) add([...path, 'title'], 'module-title', `module "${m.slug}" title must be non-empty in ru and en`)
    if (!biComplete(m.description)) add([...path, 'description'], 'module-description', `module "${m.slug}" description must be non-empty in ru and en`)
    if (!Array.isArray(m.units) || m.units.length === 0) {
      add([...path, 'units'], 'module-units', `module "${m.slug}" must have at least one unit`)
      continue
    }

    const unitSlugs = new Set<string>()
    for (const [ui, u] of m.units.entries()) {
      const unitPath = [...path, 'units', ui]
      if (!u || typeof u !== 'object' || Array.isArray(u)) {
        add(unitPath, 'unit', 'unit must be an object')
        continue
      }
      if (!UNIT_SLUG.test(u.slug)) add([...unitPath, 'slug'], 'unit-slug', `unit slug "${u.slug}" must match uN-slug (e.g. u1-intro)`)
      if (unitSlugs.has(u.slug)) add([...unitPath, 'slug'], 'duplicate-unit-slug', `duplicate unit slug "${u.slug}" in module "${m.slug}"`)
      unitSlugs.add(u.slug)
      if (!biComplete(u.title)) add([...unitPath, 'title'], 'unit-title', `unit "${u.slug}" title must be non-empty in ru and en`)
      if (!biComplete(u.objective)) add([...unitPath, 'objective'], 'unit-objective', `unit "${u.slug}" objective must be non-empty in ru and en`)
    }
  }
  return findings
}
