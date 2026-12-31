// lib/authoring/draft.ts
// S3 of the course-authoring engine: deterministically weave a unit's ResearchNotes (S2)
// into a valid 4-Phase MDX lesson draft (S4 polishes the prose later). Pure, no LLM/I/O.
import type { Locale } from '@/lib/dictionaries'
import type { ResearchNotes } from './research'
import { findDehustle } from './dehustle'
import { lineAt, normalizeEol, phaseBlock, phaseOrderFinding, type Finding } from './finding'

export { normalizeEol } from './finding'

export interface DraftInput {
  unitTitle: string
  unitIndex: number   // 0-based
  moduleIndex: number // 0-based
  objective: string
  notes: ResearchNotes
  locale: Locale
}

// A clean, de-hustle-safe English fixture aligned to 01-sample/u1-intro. No write/type verbs.
export const SAMPLE_NOTES: ResearchNotes = {
  concepts: [
    'A course module is a small arc: one idea, built up and then applied',
    'You learn by doing a real step, not by collecting theory',
  ],
  hook: 'a hall of mirrors where each reflection already knows one slice of your work',
  misconception: 'that you must understand everything before you can start',
  practice: 'name one real task you want this module to help you finish',
  sources: ['the course README', 'your own weekly workflow'],
}

export function draftLesson(i: DraftInput): string {
  const { notes } = i
  const concepts = notes.concepts.map(c => `- ${c}`).join('\n')
  const frontmatter = [
    `---`,
    `title: "${i.unitTitle}"`,
    `unit: ${i.unitIndex + 1}`,
    `module: ${i.moduleIndex + 1}`,
    `duration: "TODO"`,
    `---`,
    ``,
    `{/* objective: ${i.objective} */}`,
    ``,
  ].join('\n')
  const sources = `\n{/* sources: ${notes.sources.join('; ')} */}\n`

  if (i.locale === 'en') {
    return frontmatter + [
      `<Phase type="activation">`,
      ``,
      `Picture this: ${notes.hook}.`,
      ``,
      `Run it in your head — where have you met this before?`,
      ``,
      `</Phase>`,
      ``,
      `<Phase type="reflection">`,
      ``,
      `Many assume: ${notes.misconception}.`,
      ``,
      `Check it in your head: is that true for you?`,
      ``,
      `</Phase>`,
      ``,
      `<Phase type="concept">`,
      ``,
      concepts,
      ``,
      `> ⚠️ Common misconception: ${notes.misconception}`,
      ``,
      `</Phase>`,
      ``,
      `<Phase type="practice">`,
      ``,
      `Do this: ${notes.practice}`,
      ``,
      `</Phase>`,
    ].join('\n') + sources
  }

  return frontmatter + [
    `<Phase type="activation">`,
    ``,
    `Представь: ${notes.hook}.`,
    ``,
    `Прокрути это в голове — где это уже встречалось тебе?`,
    ``,
    `</Phase>`,
    ``,
    `<Phase type="reflection">`,
    ``,
    `Многие думают: ${notes.misconception}.`,
    ``,
    `Мысленно проверь: так ли это в твоём случае?`,
    ``,
    `</Phase>`,
    ``,
    `<Phase type="concept">`,
    ``,
    concepts,
    ``,
    `> ⚠️ Частое заблуждение: ${notes.misconception}`,
    ``,
    `</Phase>`,
    ``,
    `<Phase type="practice">`,
    ``,
    `Сделай: ${notes.practice}`,
    ``,
    `</Phase>`,
  ].join('\n') + sources
}

/** Activation/reflection must stay mental: the learner is never told to write or type.
 *  The rule catches the DIRECTIVE, not the word. Cut first: quoted speech ("…", “…”, «…», „…“),
 *  inline/fenced code and `>` blockquotes — those quote someone else's prompt («"write me a post"»,
 *  `Write a function`). Then EN `write`/`type` counts only at a clause start (line/sentence start,
 *  after `:;,—–`, or after and/then/now/please/first/next) — «learned to write prompts» and
 *  «code you still need to write» are descriptive and stay clean. RU «напиши/запиши» are imperative
 *  forms by themselves, so they count anywhere outside quotes (хвост волны 18, 2026-09-28). */
function writeTypeImperativeLine(text: string): number | undefined {
  const prose = text
    .replace(/```[\s\S]*?```/g, block => block.replace(/[^\n]+/g, ' '))
    .split('\n').map(l => /^\s*>/.test(l) ? '' : l.replace(/^\s*(?:[-*+]|\d+[.)])\s+/, '')).join('\n')
    .replace(/`[^`\n]*`/g, ' ')
    .replace(/"[^"\n]*"|“[^”\n]*”|«[^»\n]*»|„[^“”\n]*[“”]/g, ' ')
  const match = /(^|[^\p{L}])(напиши|запиши)(?![\p{L}])/iu.exec(prose)
    ?? /(^|[.!?:;,—–]\s*|\b(?:and|then|now|please|first|next)\s+)(?:write|type)\b/im.exec(prose)
  if (match) return lineAt(prose, match.index + match[0].length)
}

export function hasWriteTypeImperative(text: string): boolean {
  return writeTypeImperativeLine(text) !== undefined
}

/** An empty list means the draft conforms. */
export function validateDraftMdx(raw: string, file = '<draft>'): Finding[] {
  const mdx = normalizeEol(raw)
  const errors: Finding[] = []
  const add = (line: number, rule: string, msg: string) => errors.push({ level: 'error', file, line, rule, msg })
  if (!/^---\ntitle: "/.test(mdx)) add(1, 'frontmatter-title', 'frontmatter: missing title')

  const phaseError = phaseOrderFinding(mdx, file)
  if (phaseError) errors.push(phaseError)

  for (const type of ['activation', 'reflection'] as const) {
    const block = phaseBlock(mdx, type)
    if (!block) continue
    const line = writeTypeImperativeLine(block[1])
    if (line !== undefined) {
      add(lineAt(mdx, block.index) + line - 1, 'mental-phase', `${type}: contains a write/type imperative (must be mental)`)
    }
  }

  for (const match of findDehustle(mdx)) {
    add(lineAt(mdx, match.index), 'de-hustle', `de-hustle: banned term "${match[0].toLowerCase()}"`)
  }
  return errors
}
