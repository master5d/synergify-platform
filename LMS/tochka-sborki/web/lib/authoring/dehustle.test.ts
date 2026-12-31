import { describe, it, expect } from 'vitest'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { lintDehustle, lintOutlineDehustle } from './dehustle'
import type { CourseOutline } from './outline'

describe('lintDehustle', () => {
  it('catches EN profit/scarcity/avatar terms', () => {
    const hits = lintDehustle('Act now — only 3 spots left! Build your buyer avatar for passive income.')
    expect(hits).toEqual(expect.arrayContaining(['act now', 'passive income']))
    expect(hits.some(h => /spot/.test(h))).toBe(true)
    expect(hits.some(h => /avatar/.test(h))).toBe(true)
  })
  it('catches RU terms', () => {
    const hits = lintDehustle('Успей — осталось мест! Это инфобизнес про пассивный доход.')
    expect(hits).toEqual(expect.arrayContaining(['успей', 'инфобизнес', 'пассивный доход']))
  })
  it('returns [] for clean copy', () => {
    expect(lintDehustle('A calm, honest lesson about thinking with AI.')).toEqual([])
  })
  it('catches the four sprint funnel markers', () => {
    expect(lintDehustle('Make $10,000 in 3 months. Worth $900 — free for the first 20 students. Get $500 in bonuses.'))
      .toEqual(['$10,000 in 3 months', 'worth $900 — free', 'first 20', '$500 in bonuses'])
  })
  it('exempts only a labelled antipattern quote', () => {
    const quote = 'Антипаттерн: «Make $10k in 3 months. Worth $900 — free for the first 20! $500 bonuses.»'
    expect(lintDehustle(quote)).toEqual([])
    expect(lintDehustle('"Make $10k in 3 months."')).toEqual(['$10k in 3 months'])
    expect(lintDehustle(quote + ' You can still make $10k in 3 months.')).toEqual(['$10k in 3 months'])
  })
  it('accepts real lesson quantities across packs and locales', () => {
    const packs = new URL('../../packs/', import.meta.url)
    const files = readdirSync(packs, { recursive: true, withFileTypes: true })
      .filter(file => file.isFile() && file.name.endsWith('.mdx') && /[/\\]content[/\\](?:ru|en)(?:[/\\]|$)/.test(file.parentPath))
    expect(files.length).toBeGreaterThan(0)
    const hits = files.flatMap(file => {
      const path = join(file.parentPath, file.name)
      return lintDehustle(readFileSync(path, 'utf8'))
        .filter(hit => /^(?:\$|worth\b|first\b)/.test(hit))
        .map(hit => [path, hit])
    })
    expect(hits).toEqual([])
  })
})

const clean: CourseOutline = {
  name: { ru: 'Курс', en: 'Course' },
  modules: [{
    slug: '01-intro', level: 1,
    title: { ru: 'Введение', en: 'Intro' }, description: { ru: 'Спокойно', en: 'Calm' },
    units: [{ slug: 'u1-start', title: { ru: 'Старт', en: 'Start' }, objective: { ru: 'Понять основу', en: 'Grasp the basics' } }],
  }],
}

describe('lintOutlineDehustle', () => {
  it('returns [] for a clean outline', () => {
    expect(lintOutlineDehustle(clean)).toEqual([])
  })
  it('surfaces banned terms seeded into a field (deduplicated)', () => {
    const dirty = structuredClone(clean)
    dirty.modules[0].description = { ru: 'инфобизнес', en: 'passive income' }
    const hits = lintOutlineDehustle(dirty)
    expect(hits).toEqual(expect.arrayContaining(['инфобизнес', 'passive income']))
  })
})
