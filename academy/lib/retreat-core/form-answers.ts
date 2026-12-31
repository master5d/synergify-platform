import { parseCsvNumbered } from './csv'

/** `lines[i]` сохраняет номер записи `rows[i]` в исходном файле. */
export interface AnswersTable { header: string[]; rows: string[][]; lines: number[] }

export function readAnswers(text: string, strict = false): AnswersTable {
  const [header, ...rows] = parseCsvNumbered(text, strict)
  if (strict && rows.some((r) => r.cells.length > (header?.cells.length ?? 0))) {
    throw new Error('CSV record has more cells than the header')
  }
  return { header: (header?.cells ?? []).map((h) => h.trim()), rows: rows.map((r) => r.cells), lines: rows.map((r) => r.row) }
}

export const foldAnswer = (s: string) => s.normalize('NFC').toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ').trim()

/** Узнаёт в том числе пронумерованный вопрос с вариантами в скобках. */
export function normalizeHeader(s: string): string {
  return foldAnswer(s).replace(/^\d+[.)]\s*/, '').replace(/[\s?:.*]+$/, '').replace(/\s*\([^)]*\)$/, '').replace(/[\s?:.*]+$/, '')
}

interface ColumnQuestion<Id extends string> {
  id: Id
  text: { ru: string; en: string }
  short: { ru: string; en: string }
}

export function matchQuestionColumns<Id extends string>(
  header: string[], questions: readonly ColumnQuestion<Id>[], unique = false,
): Partial<Record<Id, number>> {
  const map: Partial<Record<Id, number>> = {}
  const taken = new Set<number>()
  const cols = header.map(normalizeHeader)
  for (const q of questions) {
    const names = new Set([q.text.ru, q.text.en, q.short.ru, q.short.en].map(normalizeHeader))
    const matches = cols.flatMap((c, i) => names.has(c) ? [i] : [])
    if (unique && matches.length !== 1) continue
    const i = matches.find((index) => !taken.has(index))
    if (i !== undefined) { map[q.id] = i; taken.add(i) }
  }
  return map
}

/** Без имени строки остаются отдельными. Имена сравниваются целиком, включая скобки. */
export function lastAnswerByName<T>(answers: T[], nameOf: (answer: T) => string | undefined, replaced: (old: T, latest: T) => void): T[] {
  const guests: T[] = []
  const byName = new Map<string, number>()
  for (const answer of answers) {
    const key = foldAnswer(nameOf(answer) ?? '')
    const previous = byName.get(key)
    if (previous === undefined) {
      if (key) byName.set(key, guests.length)
      guests.push(answer)
    } else {
      replaced(guests[previous], answer)
      guests[previous] = answer
    }
  }
  return guests
}
