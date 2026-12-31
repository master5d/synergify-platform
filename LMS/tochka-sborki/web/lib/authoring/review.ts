// lib/authoring/review.ts
// S4 of the course-authoring engine: deterministic readability + pedagogy lints (the "review
// pass" as an executable gate) + (Task 2) a polish PROMPT the author's agent uses to tighten
// prose. No live LLM. Pure. Run alongside S3's validateDraftMdx.

import type { Locale } from '@/lib/dictionaries'
import { formatFinding, lineAt, normalizeEol, phaseBlock, phaseOrderFinding, PHASES, type Finding } from './finding'
import { longSentenceException } from './review-exceptions'

const MAX_SENTENCE_WORDS = 25
const MIN_PRACTICE_CHARS = 20
// «TODO.md» — имя файла, которому учит модуль 05, а не заглушка: TODO с расширением файла не считается
// (то же исключение, что PLACEHOLDER в lib/content/alignment.ts).
const LEFTOVER_TODO = /\bTODO\b(?!\.\w)/

// Prose lines = phase body lines minus structural ones (Phase tags, MDX comments, headers),
// with a leading bullet (`- `) or callout (`> `) marker stripped. Checked per line so that
// bullets (which lack terminal punctuation) are never joined into one giant "sentence".
function phaseProseLines(body: string, firstLine: number) {
  return body
    .split('\n')
    .map((text, index) => ({ text: text.trim(), line: firstLine + index }))
    .filter(({ text }) => !/^(?:<\/?Phase|\{\/\*|#)/.test(text))
    .map(({ text, line }) => ({ text: text.replace(/^-\s+/, '').replace(/^>\s*/, '').trim(), line }))
    .filter(({ text }) => text.length > 0)
}

// Pedagogy checks (S4 addendum, intake LMS#7/#9): mechanically decidable from the lesson
// text alone. Anything that needs semantic judgment (prerequisites named, terms explained
// at first use, exercises tied to covered material, sources not fabricated, Mayer's 12
// principles) has no mechanical marker in this repo yet and stays out — see BACKLOG.md.

// The 4-phase order is not just house style: components/phase.tsx hardcodes the same
// PHASE_ORDER to drive the unit wizard, and validateDraftMdx enforces it for fresh drafts.
// A shipped lesson that authored its phases out of order broke that contract silently.
export function lintPhaseOrder(raw: string, file = '<draft>'): Finding[] {
  const mdx = normalizeEol(raw)
  const found = [...mdx.matchAll(/<Phase type="(\w+)">/g)].map(m => m[1])
  const present = PHASES.filter(p => found.includes(p))
  if (found.length !== PHASES.length || present.length !== PHASES.length) return [] // missing/duplicate phase — flagged elsewhere
  const finding = phaseOrderFinding(mdx, file)
  return finding ? [finding] : []
}

export function lintReadability(raw: string, file = '<draft>'): Finding[] {
  const mdx = normalizeEol(raw)
  const findings: Finding[] = []
  for (const type of PHASES) {
    const phase = phaseBlock(mdx, type)
    const body = phase?.[1] ?? ''
    const open = mdx.indexOf(`<Phase type="${type}">`)
    const firstLine = lineAt(mdx, open < 0 ? mdx.length : open)
    if (body.trim().length === 0) {
      findings.push({ level: 'error', file, line: firstLine, rule: 'empty-phase', msg: `${type}: empty phase body` })
      continue
    }
    const todo = LEFTOVER_TODO.exec(body)
    if (todo) {
      findings.push({
        level: 'error', file, line: firstLine + lineAt(body, todo.index) - 1,
        rule: 'leftover-todo', msg: `${type}: leftover TODO`,
      })
    }

    const lines = phaseProseLines(body, firstLine)
    for (const { text, line } of lines) {
      for (const sentence of text.split(/[.!?…]+/)) {
        const n = sentence.trim().split(/\s+/).filter(Boolean).length
        if (n > MAX_SENTENCE_WORDS) {
          const reason = longSentenceException(file, text, sentence)
          const msg = `${type}: long sentence (${n} words)`
          findings.push({
            level: reason ? 'info' : 'warning', file, line, rule: 'long-sentence',
            msg: reason ? `${msg} — ${reason}` : msg,
          })
        }
      }
    }
    if (type === 'practice' && lines.map(l => l.text).join(' ').length < MIN_PRACTICE_CHARS) {
      findings.push({
        level: 'error', file, line: lines[0]?.line ?? firstLine, rule: 'vague-practice',
        msg: 'practice: too vague — needs a concrete applied step',
      })
    }
  }
  return findings
}

/** A bilingual, de-hustled prompt handing the agent the draft + review findings for a
 *  tightened rewrite. The author re-runs the result through validateDraftMdx + lintReadability. */
export function buildPolishPrompt(mdx: string, findings: Finding[], locale: Locale): string {
  const actionable = findings.filter(f => f.level !== 'info')
  if (locale === 'en') {
    const f = actionable.length
      ? 'Address these review findings:\n' + actionable.map(x => `- ${formatFinding(x)}`).join('\n')
      : 'No automated findings — just tighten the prose.'
    return [
      `Here is a draft lesson from my course — honest, calm, no selling.`,
      `Tighten it: conversational tone, sentences under 25 words, plain language.`,
      `Write so any beginner understands it without tuning to their perception style: clarity comes first, personalization sits on top — never instead.`,
      `Keep the frontmatter and the four phases in order (activation, reflection, concept, practice). Keep activation and reflection mental — never ask the learner to write or type. Keep the practice step concrete.`,
      f,
      `Return only the revised MDX, nothing else.`,
      ``,
      `--- DRAFT ---`,
      mdx,
    ].join('\n')
  }
  const f = actionable.length
    ? 'Устрани эти замечания ревью:\n' + actionable.map(x => `- ${formatFinding(x)}`).join('\n')
    : 'Автоматических замечаний нет — просто подтяни текст.'
  return [
    `Вот черновик урока моего курса — честно, спокойно, без продаж.`,
    `Подтяни: разговорный тон, предложения короче 25 слов, простой язык.`,
    `Пиши так, чтобы понял любой новичок без подстройки под его стиль восприятия: ясность первична, персонализация — поверх, не вместо.`,
    `Сохрани фронтматтер и четыре фазы по порядку (activation, reflection, concept, practice). Активацию и рефлексию оставь мысленными — не проси ученика писать или печатать. Практический шаг оставь конкретным.`,
    f,
    `Верни только исправленный MDX, ничего лишнего.`,
    ``,
    `--- DRAFT ---`,
    mdx,
  ].join('\n')
}
