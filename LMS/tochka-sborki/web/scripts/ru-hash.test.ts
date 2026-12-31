import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { expect, it, vi } from 'vitest'
import { sourceHash } from '../lib/lesson-views/extract'
import { stampRuHash, translationUnits, warnIfStale } from './ru-hash.mjs'

it('warns when RU changes after the EN translation was stamped', () => {
  const ru = '---\ntitle: Урок\n---\nПервый шаг.\n'
  const en = '---\r\ntitle: Lesson\r\n---\r\nFirst step.\r\n'
  const stamped = stampRuHash(ru, en)
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  try {
    warnIfStale(ru.replaceAll('\n', '\r\n'), stamped, 'example/module/unit')
    expect(warn).not.toHaveBeenCalled()
    warnIfStale(ru.replace('Первый', 'Следующий'), stamped, 'example/module/unit')
    expect(warn).toHaveBeenCalledExactlyOnceWith(
      'ru_hash: example/module/unit — проверь перевод по текущему RU-юниту',
    )
    expect(stampRuHash(ru, stamped)).toBe(stamped)
    expect(sourceHash(stamped, [])).toBe(sourceHash(en, []))
  } finally {
    warn.mockRestore()
  }
})

it('reports stale or missing translation stamps as warnings', () => {
  const packs = fileURLToPath(new URL('../packs/', import.meta.url))
  const units = [...translationUnits(packs)]
  expect(units.length).toBeGreaterThan(0)
  for (const unit of units) {
    warnIfStale(readFileSync(unit.ru, 'utf8'), readFileSync(unit.en, 'utf8'), unit.id)
  }
})

it('keeps an existing translation stamp through review status changes', () => {
  const ru = '---\ntitle: Урок\n---\nПервый шаг.\n'
  const en = '---\ntitle: Lesson\n---\nFirst step.\n'
  const stamped = stampRuHash(ru, en)
  const reviewed = ru.replace('title: Урок', 'title: Урок\nreview: owner-read')
  expect(stampRuHash(reviewed, en)).toBe(stamped)
  expect(stampRuHash(reviewed.replace('Первый', 'Второй'), en)).not.toBe(stamped)
})
