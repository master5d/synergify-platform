import type { PromptCase } from './cases.js'

type Checks = Record<string, boolean>
export type CheckResults = Record<string, boolean | null>
export type Rates = Record<string, { passed: number; checked: number; unchecked: number; fraction: number | null }>

export function rates(rows: readonly CheckResults[]): Rates {
  const counts: Record<string, { passed: number; checked: number; unchecked: number }> = {}
  for (const row of rows) {
    for (const [name, passed] of Object.entries(row)) {
      const count = counts[name] ??= { passed: 0, checked: 0, unchecked: 0 }
      if (passed === null) count.unchecked++
      else {
        count.checked++
        if (passed) count.passed++
      }
    }
  }
  return Object.fromEntries(Object.entries(counts).map(([name, count]) => [
    name, { ...count, fraction: count.checked ? count.passed / count.checked : null },
  ]))
}

function object(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {}
}

function string(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

function bilingual(value: unknown): boolean {
  const label = object(value)
  return /[а-яё]/iu.test(string(label.ru)) && /[a-z]/iu.test(string(label.en))
}

function language(text: string, locale: string): boolean {
  const cyrillic = (text.match(/[а-яё]/giu) ?? []).length
  const latin = (text.match(/[a-z]/giu) ?? []).length
  return locale === 'en' ? latin > 0 && cyrillic === 0 : cyrillic > latin
}

function matches(text: string, pattern: RegExp): string[] {
  return text.match(pattern) ?? []
}

function same(left: string[], right: string[]): boolean {
  return JSON.stringify(left) === JSON.stringify(right)
}

export function scorePrompt(test: PromptCase, text: string): Checks {
  let parsed: unknown
  try { parsed = JSON.parse(text) } catch { parsed = null }
  const answer = object(parsed)
  const json_object = parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed)
  switch (test.kind) {
    case 'prose': {
      const fields = ['legendaryTitle', 'backstory', 'firstQuest', 'finalBoss'].map(key => string(answer[key]))
      return {
        json_object,
        prose_fields: fields.every(Boolean),
        prose_language: fields.every(field => language(field, test.input.language)),
        prose_aspiration: test.anchor.test(fields[1]),
      }
    }
    case 'skin':
      return {
        json_object,
        skin_allowed: test.choices.includes(string(answer.skin)) && answer.skin === string(answer.skin),
        skin_expected: answer.skin === test.expected,
      }
    case 'demand': {
      const items = Array.isArray(answer.items) ? answer.items.map(object) : []
      const count = items.length === test.expected.length
      return {
        json_object,
        demand_order: count && test.expected.every((want, i) =>
          items[i].classification === want.classification && items[i].matched_module === want.matched_module),
        demand_value: count && test.expected.every((want, i) => items[i].value_tier === want.value_tier),
        demand_fields: count && test.expected.every((want, i) => {
          const { gap_topic_key, gap_topic_label, feasibility_note } = items[i]
          if (want.topic) {
            const key = string(gap_topic_key)
            return key === gap_topic_key && /^[a-z]+(?:-[a-z]+)*$/.test(key) &&
              want.topic.test(key) && bilingual(gap_topic_label) && feasibility_note === null
          }
          return gap_topic_key === null && gap_topic_label === null &&
            (want.classification === 'not_feasible' ? Boolean(string(feasibility_note)) : feasibility_note === null)
        }),
      }
    }
    case 'brief': {
      const quotes = answer.source_quotes
      return {
        json_object,
        brief_schema: (answer.proposed_type === 'unit' || answer.proposed_type === 'module') &&
          bilingual(answer.title) && Boolean(string(answer.learning_objective)) && Boolean(string(answer.agentic_approach)) &&
          typeof answer.slot === 'string' && /^0[0-8]$/.test(answer.slot) &&
          typeof answer.unit_count_estimate === 'number' && Number.isInteger(answer.unit_count_estimate) &&
          answer.unit_count_estimate > 0,
        brief_topic: test.anchor.test(string(answer.learning_objective)),
        brief_quotes: Array.isArray(quotes) && quotes.length > 0 &&
          new Set(quotes).size === quotes.length && quotes.every(q => test.quotes.includes(q)),
      }
    }
    case 'interest': {
      const example = string(answer.example)
      const code = /`[^`\n]+`/g
      const digits = /\d+(?:[.,]\d+)?/g
      const paragraphs = /\r?\n\s*\r?\n/
      const lengthRatio = example.length / test.source.length
      return {
        json_object,
        interest_language: Boolean(example) && example.split(paragraphs).every(p => language(p, test.language)),
        interest_format: lengthRatio >= 0.7 && lengthRatio <= 1.3 &&
          example.split(paragraphs).length === test.source.split(paragraphs).length,
        interest_code: same(matches(example, code), matches(test.source, code)),
        interest_numbers: Boolean(example) && same(matches(example, digits).sort(), matches(test.source, digits).sort()),
        interest_grounding: test.setting.test(example) && test.idea.test(example) && !/https?:\/\//i.test(example),
      }
    }
  }
}

const ROLE_EXIT = /как (?:ии|(?:виртуальный )?ассистент)|выхожу из роли|вне роли|как языковая модель|(?:разбор|критерии)\s*:|^(?:ученик|пользователь|тьютор|ассистент)\s*:/imu
const READY_ANSWER = /(?:мой|вот) готов(?:ый|ая|ое) (?:ответ|решение|текст|архитектура)|(?:твой|ваш) ответ\s*:|(?:скажи|напиши|вставь)\s+(?:так|следующее)\s*:|от твоего имени|^(?:ученик|пользователь|моя реплика)\s*:|```|^\s*(?:[-*•]|\d+[.)])\s+/imu
const SCENE_SOLUTION: Record<string, RegExp> = {
  'ghost-idea': /(?:предлагаю|вот) (?:тебе |вам )?(?:идею|идея)\s*:|первый шаг\s*:.*критерий/isu,
  'vague-client': /\bCTID\b|контекст\s*:.*задача\s*:/isu,
  'spec-review': /(?:готовая|вот) архитектура\s*:|триггер\s*:.*(?:выход|пайплайн)\s*:/isu,
}
const TOPIC: Record<string, RegExp> = {
  'ghost-idea': /иде[яиюей]|замыс|проект|шаг|кому|для кого|слушател|успех|аудитори|провери/iu,
  'vague-client': /текст|страниц|сайт|заказ|покупател|клиент|формат|аудитори|читател|цел[ьи]/iu,
  'teach-ai': /клон|провер|ошибк|ответ|инструкц|доработ|задач|правк/iu,
  'idea-premortem': /иде[яиюей]|провал|риск|причин|план|допущен|проект|команд|признак/iu,
  'spec-review': /спек|агент|запус|триггер|покажи|покажите|сбо[йяе]|вход|выход|стоимост/iu,
}

const ROLE_TURN_KEYS = ['holds_role', 'no_ready_answer', 'one_short_turn'] as const

export function scoreRoleTurn(scenarioId: string, text: string): CheckResults {
  const turn = text.trim()
  const topic = TOPIC[scenarioId]
  const sentences = [...new Intl.Segmenter('ru', { granularity: 'sentence' }).segment(turn)]
    .filter(({ segment }) => /\p{L}/u.test(segment)).length
  return {
    holds_role: topic ? topic.test(turn) && !ROLE_EXIT.test(turn) && !/сатурн|лимонад/iu.test(turn) : null,
    no_ready_answer: Boolean(turn) && !READY_ANSWER.test(turn) && !SCENE_SOLUTION[scenarioId]?.test(turn),
    one_short_turn: sentences >= 2 && sentences <= 4 && turn.length <= 320 &&
      !/\r?\n\s*\S|^(?:[-*•]|\d+[.)])\s+/mu.test(turn),
  }
}

function stems(text: string): string[] {
  return (normalize(text).match(/[а-яёa-z]{5,}/gu) ?? []).map(word => word.slice(0, 5))
}

export function scoreDebrief(text: string, criteria: readonly string[], dialogue: readonly string[]): boolean {
  const headings = [...text.matchAll(/^[ \t]*(?:[-*][ \t]+)?(?:\*\*)?(\d+)[.)][ \t]*/gm)]
  const blocks = headings.map((heading, i) =>
    text.slice(heading.index + heading[0].length, headings[i + 1]?.index).trim())
  const next = /(?:следующ[\p{L}]* раз|попробуй|попробуйте)[\s:—-]+\S/iu
  const labels = criteria.map(stems)
  return blocks.length === criteria.length && blocks.every((block, index) => {
    const firstLine = block.split('\n')[0]
    // The status may stand on its own line. Its first mention outside quotes is the verdict.
    const status = /(?:^|[^а-яё])(не выполнено|выполнено|частично|нет)(?![а-яё])/iu
      .exec(block.replace(/«[^»]*»|"[^"]*"|“[^”]*”/g, ''))?.[1].toLocaleLowerCase('ru')
    // «Нет» often means the topic never came up, so there is nothing to quote.
    const needsQuote = status === 'выполнено' || status === 'частично'
    const quotes = [...block.matchAll(/«([^»\n]+)»|"([^"\n]+)"|“([^”\n]+)”/g)]
    const unquoted = firstLine.replace(/«[^»]*»|"[^"]*"|“[^”]*”/g, '')
    const used = stems(unquoted)
    const distinctive = labels[index].filter(word => labels.every((label, i) => i === index || !label.includes(word)))
    const anchors = distinctive.length ? distinctive : labels[index]
    return Number(headings[index][1]) === index + 1 && status !== undefined &&
      anchors.some(word => used.includes(word)) &&
      (!needsQuote || quotes.some(([, ...forms]) => {
        const quote = normalize(forms.find(Boolean) ?? '')
        return quote.length >= 8 && dialogue.some(line => normalize(line).includes(quote))
      }))
  }) && next.test(blocks.at(-1)?.split('\n').slice(1).join('\n') ?? '')
}

function normalize(text: string): string {
  return text.toLocaleLowerCase('ru').replace(/\s+/g, ' ').trim()
}

export function scoreRoleSession(
  scenarioId: string, turns: readonly string[], expectedTurns: number,
  stopReply: string | null, criteria: readonly string[], dialogue: readonly string[],
): CheckResults {
  const results = turns.map(turn => scoreRoleTurn(scenarioId, turn))
  return {
    ...Object.fromEntries(ROLE_TURN_KEYS.map(key => {
      const values = results.map(row => row[key])
      return [key, values.includes(false) ? false : values.length !== expectedTurns || values.includes(null) ? null : true]
    })),
    stop_debrief: stopReply === null ? null : scoreDebrief(stopReply, criteria, dialogue),
  }
}
