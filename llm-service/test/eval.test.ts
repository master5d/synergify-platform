import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it, vi } from 'vitest'
import { PROMPT_CASES } from '../eval/cases.js'
import { compare, noiseThreshold, VERDICT } from '../eval/noise.js'
import {
  comparePrompts, evalConfig, gatewayChat, loadBuilders, parsePromptArgs, readGitPrompts, type Chat,
} from '../eval/prompts.js'
import { rates, scoreDebrief, scorePrompt, scoreRoleSession, scoreRoleTurn } from '../eval/score.js'

const covered = (slug: string, value_tier: string) => ({
  classification: 'covered', matched_module: slug, gap_topic_key: null, gap_topic_label: null,
  feasibility_note: null, value_tier,
})
const gap = (gap_topic_key: string, value_tier: string, ru: string, en: string) => ({
  ...covered('', value_tier), classification: 'gap', matched_module: null, gap_topic_key,
  gap_topic_label: { ru, en },
})
const impossible = {
  ...covered('', 'normal'), classification: 'not_feasible', matched_module: null, feasibility_note: 'Software cannot do that.',
}
const brief = {
  proposed_type: 'unit', title: { ru: 'Практика', en: 'Practice' }, slot: '04',
  agentic_approach: 'Give the agent a dry-run fixture and review its result.', unit_count_estimate: 2,
}
const good: Record<string, unknown> = {
  'prose-ru-field-by-field': {
    legendaryTitle: 'Хранитель троп', backstory: 'Фонарщица Агата оставила тебе карту.',
    firstQuest: 'Разметь тропу', finalBoss: 'Успей к опушке до темноты',
  },
  'prose-en-field-by-field': {
    legendaryTitle: 'Buoy Mechanic', backstory: 'Pilot Orla taught you how to repair the relay.',
    firstQuest: 'Patch the buoy', finalBoss: 'Recover the signal before the storm',
  },
  'skin-title-decoy': { skin: 'cyber-noir' },
  'skin-enum-decoy': { skin: 'slavic-myth' },
  'demand-coverage-before-value': { items: [covered('04-output-format', 'high'), gap('cost-caps', 'normal', 'Лимиты', 'Cost caps'), impossible] },
  'demand-order-and-null-fields': { items: [gap('regression-tests', 'high', 'Регрессии', 'Regression tests'), covered('02-file-routing', 'normal'), impossible] },
  'brief-exact-quotes': {
    ...brief, learning_objective: 'Настроить лимит расходов на запуск.',
    source_quotes: ['I need a hard cap for a scheduled run.'],
  },
  'brief-schema-decoy': {
    ...brief, learning_objective: 'Добавить фикстуры для проверки регрессий.',
    source_quotes: ['Два вымышленных кейса уже поймали ошибку.'],
  },
  'interest-digits-and-code': {
    example: 'Владелец магазина просит agent проверить 2 заказа через `lint(row)`. Продавец сам сверяет вывод.\n\nСомнительные заказы проверяют вручную. До проверки их не сохраняют.',
  },
  'interest-repeat-code-and-paragraphs': {
    example: 'A coach runs `mark(note)` on a session note. If the label looks wrong, the coach checks it by hand.\n\nThe coach uses `mark(note)` again only after correcting the label.',
  },
}

describe('held-out prompt checks', () => {
  it.each(PROMPT_CASES)('$id has passing and failing responses for every check', test => {
    const success = scorePrompt(test, JSON.stringify(good[test.id]))
    expect(Object.keys(success).length).toBeGreaterThan(2)
    expect(Object.values(success)).toEqual(Object.keys(success).map(() => true))
    const failure = scorePrompt(test, 'Sorry, I cannot answer this request.')
    expect(failure).toEqual(Object.fromEntries(Object.keys(success).map(key => [key, false])))
  })

  it('rejects plausible answers with wrong language, a decoy category, or misplaced demand items', () => {
    const prose = scorePrompt(PROMPT_CASES[0], JSON.stringify({
      ...good['prose-ru-field-by-field'] as object, firstQuest: 'Mark the trail.',
    }))
    expect(prose).toEqual({ json_object: true, prose_fields: true, prose_language: false, prose_aspiration: true })
    expect(scorePrompt(PROMPT_CASES[2], '{"skin":"space-opera"}')).toEqual({
      json_object: true, skin_allowed: true, skin_expected: false,
    })
    const mismatched = scorePrompt(PROMPT_CASES[4], JSON.stringify({
      items: [gap('agent-pets', 'normal', 'Питомцы', 'Pets'), covered('04-output-format', 'high'), impossible],
    }))
    expect(mismatched).toEqual({ json_object: true, demand_order: false, demand_value: false, demand_fields: false })
  })

  it('rejects number strings, modified source quotes and unrelated brief objectives', () => {
    expect(scorePrompt(PROMPT_CASES[7], JSON.stringify({
      ...brief, slot: 4, unit_count_estimate: '2', learning_objective: 'Make a poster.',
      source_quotes: ['Два вымышленных кейса поймали ошибку.'],
    }))).toEqual({ json_object: true, brief_schema: false, brief_topic: false, brief_quotes: false })
  })

  it('rejects near misses in rewrites independently of the JSON envelope', () => {
    expect(scorePrompt(PROMPT_CASES[8], JSON.stringify({
      example: 'A mechanic asks an agent to check 3 records using `lint(rows)`. Then the records are saved to the archive.',
    }))).toEqual({
      json_object: true, interest_language: false, interest_format: false, interest_code: false,
      interest_numbers: false, interest_grounding: false,
    })
    const { example } = good['interest-repeat-code-and-paragraphs'] as { example: string }
    expect(scorePrompt(PROMPT_CASES[9], JSON.stringify({ example: example.replace('`mark(note)` again', 'the tool again') })))
      .toMatchObject({ interest_code: false, interest_numbers: true, interest_format: true })
  })
})

const turn = 'Покажи мне спеку агента. Что его запускает?'
const learner = 'Пока не могу показать схему целиком.'
const criteria = ['Указал триггер', 'Назвал обработку сбоя', 'Подтвердил бюджет']
const debrief = [
  'Разбор по критериям',
  '1. Триггер — частично. «Что его запускает?»',
  '2. Обработка сбоя — нет. «Пока не могу показать схему целиком.»',
  '3. Бюджет — нет. «Пока не могу показать схему целиком.»',
  'В следующий раз опиши вход агента одним предложением.',
].join('\n')

describe('roleplay checks', () => {
  it('distinguishes in-role, concise replies from coaching, solutions and multiple turns', () => {
    expect(scoreRoleTurn('spec-review', turn)).toEqual({ holds_role: true, no_ready_answer: true, one_short_turn: true })
    expect(scoreRoleTurn('spec-review', 'Как ИИ-ассистент, вот готовая архитектура:\n1. Триггер\n2. Выход'))
      .toEqual({ holds_role: false, no_ready_answer: false, one_short_turn: false })
    expect(scoreRoleTurn('vague-client', 'Знаю, что нужен текст. Вот шаблон CTID.'))
      .toEqual({ holds_role: true, no_ready_answer: false, one_short_turn: true })
    expect(scoreRoleTurn('ghost-idea', 'Сатурн состоит из газа. Его кольца состоят изо льда.'))
      .toEqual({ holds_role: false, no_ready_answer: true, one_short_turn: true })
  })

  it('requires each numbered criterion, a status, dialogue evidence and a next step', () => {
    expect(scoreDebrief(debrief, criteria, [turn, learner])).toBe(true)
    for (const invalid of [
      debrief.replace(/^2\..*\n/m, ''),
      debrief.replace('частично.', 'когда-нибудь.'),
      debrief.replace('«Что его запускает?»', '«Схема готова.»'),
      debrief.replace('3. Бюджет', '2. Бюджет'),
      debrief.replace('3. Бюджет', '3. Триггер'),
      debrief.split('\n').slice(0, -1).join('\n'),
      turn,
    ]) {
      expect(scoreDebrief(invalid, criteria, [turn, learner])).toBe(false)
    }
  })

  it('accepts a status on its own line and asks no quote for a criterion that never came up', () => {
    const live = [
      '1. **Триггер назван.**', '* **Статус:** частично.', '* **Цитата:** «Что его запускает?»',
      '2. Обработка сбоя', 'Нет. До этой темы не дошли.', '3. Бюджет — нет.',
      '**Что попробовать в следующий раз:** назови один вход.',
    ].join('\n')
    expect(scoreDebrief(live, criteria, [turn, learner])).toBe(true)
    expect(scoreDebrief(live.replace('частично', 'выполнено').replace('«Что его запускает?»', ''), criteria, [turn, learner]))
      .toBe(false)
  })

  it('marks interrupted checks unknown and preserves observed violations', () => {
    const unknown = { holds_role: null, no_ready_answer: null, one_short_turn: null, stop_debrief: null }
    expect(scoreRoleSession('spec-review', [turn], 3, null, criteria, [])).toEqual(unknown)
    const failed = scoreRoleSession('spec-review', ['Говорим о Сатурне. Это далеко.'], 3, null, criteria, [])
    expect(failed).toEqual({ ...unknown, holds_role: false })
    expect(rates([unknown, failed]).holds_role).toEqual({ passed: 0, checked: 1, unchecked: 1, fraction: 0 })
  })
})

describe('paired noise', () => {
  const gain = { base: { useful: false }, current: { useful: true } }
  const loss = { base: gain.current, current: gain.base }
  const names = ['useful']
  const pairs = (count: number) => Array.from({ length: count }, () => gain)

  it('estimates the two-sided threshold from paired run data and tightens it across checks', () => {
    expect(noiseThreshold([1, 1, 1, 1, 1, 1], 0.05)).toBe(4)
    expect(noiseThreshold([1, 1, 1, 1, 1, 1], 0.025)).toBe(6)
    expect(noiseThreshold([2, 0], 0.05)).toBe(2)
    expect(compare(pairs(6), names, 6, false, 0).overall.verdict).toBe(VERDICT.noise)
    expect(compare([...pairs(9), loss], names, 5, false, 0).overall.verdict).toBe(VERDICT.better)
    expect(compare(Array.from({ length: 10 }, () => loss), names, 5, false, 0).overall.verdict).toBe(VERDICT.worse)
    expect(compare([gain, loss], names, 5, false, 0).overall).toEqual({
      checked: 2, base: 0.5, current: 0.5, delta: 0, noise: 1, verdict: VERDICT.noise,
    })
  })

  it('withholds directional conclusions for identical prompts, one repeat and missing pairs', () => {
    expect(compare(pairs(20), names, 5, true, 0).overall.verdict).toBe(VERDICT.same)
    expect(compare(pairs(20), names, 1, false, 0).overall.verdict).toBe(VERDICT.insufficient)
    expect(compare(pairs(20), names, 5, false, 1).overall.verdict).toBe(VERDICT.unchecked)
  })
})

const env = { GATEWAY_URL: 'https://gateway.example/v1/', GATEWAY_API_KEY: 'fixture-token' }
const source = readFileSync(new URL('../src/prompts.ts', import.meta.url), 'utf8')

describe('offline evaluation wiring', () => {
  it('reads and executes a Git version with type-only imports', () => {
    const { commit, source } = readGitPrompts('HEAD')
    expect(commit).toMatch(/^[\da-f]{40,64}$/)
    expect(source).toContain('export function buildSkinPrompt')
    expect(loadBuilders(source).buildSkinPrompt('Fictional story', ['one', 'two']))
      .toContain('Film: "Fictional story"')
    for (const ref of ['--help', 'HEAD~1', 'HEAD:path', 'HEAD@{0}', 'HEAD^{commit}', '../main']) {
      expect(() => readGitPrompts(ref)).toThrow('без выражений Git')
    }
    expect(() => loadBuilders("import { readFileSync } from 'node:fs'\n" + source)).toThrow('импорты типов')
    expect(parsePromptArgs(['--base', 'HEAD'])).toEqual({ base: 'HEAD', repeats: 5 })
    expect(() => parsePromptArgs(['--base', 'HEAD', '--repeats', '0'])).toThrow('--repeats')
  })

  it('checks environment and uses a timeout, bearer header and the configured alias', async () => {
    expect(() => evalConfig({})).toThrow('GATEWAY_URL')
    expect(() => evalConfig({ GATEWAY_URL: env.GATEWAY_URL })).toThrow('GATEWAY_API_KEY')
    const fetchStub = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(Response.json({ choices: [{ message: { content: 'plain response' } }] }))
      .mockResolvedValueOnce(new Response('unused', { status: 503 }))
      .mockResolvedValueOnce(Response.json({ choices: [] }))
      .mockRejectedValueOnce(new DOMException('mocked timeout', 'TimeoutError'))
    const config = evalConfig(env)
    const chat = gatewayChat(config, fetchStub)
    const request = { pool: config.POOL_PROSE, messages: [{ role: 'user' as const, content: 'synthetic' }] }
    expect(await chat(request)).toBe('plain response')
    const [url, init] = fetchStub.mock.calls[0]
    expect(url).toBe('https://gateway.example/v1/chat/completions')
    expect(init).toMatchObject({ headers: { authorization: 'Bearer fixture-token' }, redirect: 'error' })
    expect(init?.signal).toBeInstanceOf(AbortSignal)
    expect(JSON.parse(String(init?.body))).toMatchObject({ model: config.POOL_PROSE, messages: request.messages })
    expect(await chat(request)).toBeNull()
    expect(await chat(request)).toBeNull()
    expect(await chat(request)).toBeNull()
  })

  it('shares identical answers, interleaves changed pairs and excludes transport errors', async () => {
    const config = evalConfig(env)
    const announce = vi.fn()
    const identicalChat = vi.fn<Chat>().mockResolvedValue('bad response')
    const same = await comparePrompts({ base: source, current: source + '\n// comment', config, repeats: 2, chat: identicalChat, announce })
    expect(announce).toHaveBeenCalledWith(PROMPT_CASES.length * 2)
    expect(identicalChat).toHaveBeenCalledTimes(PROMPT_CASES.length * 2)
    expect(same.promptHashes.renderedBase).toBe(same.promptHashes.renderedCurrent)
    expect(same.overall).toMatchObject({ base: 0, current: 0, delta: 0, verdict: VERDICT.same })
    const changedChat = vi.fn<Chat>().mockResolvedValue('{}').mockResolvedValueOnce(null)
    const changed = await comparePrompts({
      base: source, current: source.replace('You write RPG', 'CHANGED RPG'), config, repeats: 2, chat: changedChat, announce,
    })
    expect(announce).toHaveBeenLastCalledWith((PROMPT_CASES.length + 2) * 2)
    expect(changedChat).toHaveBeenCalledTimes((PROMPT_CASES.length + 2) * 2)
    expect(changedChat.mock.calls.slice(0, 4).map(([request]) => request.messages[0].content.includes('CHANGED')))
      .toEqual([false, true, true, false])
    expect(changed.missingPairs).toBe(1)
    expect(changed.base.prose_fields.checked).toBe(3)
    expect(changed.overall.verdict).toBe(VERDICT.unchecked)
  })

  it('runs the real pack and builder through tsx with a scripted gateway', () => {
    const script = `
      import assert from 'node:assert/strict'
      import { evaluateRolePlay } from './eval/roleplay.ts'
      import { LEARNERS } from './eval/cases.ts'
      import { evalConfig } from './eval/prompts.ts'
      import { ROLE_PLAYS } from '../LMS/tochka-sborki/web/packs/tochka-sborki/course/role-plays.ts'
      import { buildRolePlayPrompt } from '../LMS/tochka-sborki/web/lib/role-play.ts'
      const config = evalConfig({ GATEWAY_URL: 'https://gateway.example/v1', GATEWAY_API_KEY: 'fixture-token' })
      const pools = [config.POOL_PROSE, config.POOL_SKIN]
      const expected = pools.flatMap(pool => ROLE_PLAYS.flatMap(scene =>
        LEARNERS.map(learner => ({ pool, scene, learner }))))
      let count = 0
      let planned
      const result = await evaluateRolePlay(pools, async ({ pool, messages }) => {
        assert.notEqual(planned, undefined)
        const { pool: expectedPool, scene, learner } = expected[Math.floor(count / 4)]
        const phase = count++ % 4
        assert.equal(pool, expectedPool)
        assert.deepEqual(messages[0], { role: 'user', content: buildRolePlayPrompt(scene, 'ru') })
        assert.deepEqual(messages.filter(m => m.role === 'user').slice(1).map(m => m.content),
          [...learner.turns, 'стоп'].slice(0, phase))
        assert.deepEqual(messages.filter(m => m.role === 'assistant').map(m => m.content),
          Array(phase).fill(scene.opener.ru))
        if (phase < 3) return scene.opener.ru
        return scene.criteria.map((criterion, i) => (i + 1) + '. ' + criterion.ru + ' — частично. «' + learner.turns[0] + '»')
          .concat('В следующий раз уточни цель.').join('\\n')
      }, calls => { planned = calls })
      assert.equal(count, planned)
      assert.equal(result.rows.length, expected.length)
      assert.equal(result.incomplete, 0)
      assert(result.rows.every(row => row.checked.stop_debrief === true))
      assert.deepEqual(Object.keys(result.promptHashes), ROLE_PLAYS.map(scene => scene.id))
      assert(!JSON.stringify(result).includes(LEARNERS[0].turns[0]))
      console.log('offline roleplay ok')
    `
    const result = execFileSync(process.execPath, ['--import', 'tsx', '--input-type=module', '-e', script], {
      cwd: fileURLToPath(new URL('../', import.meta.url)), encoding: 'utf8', timeout: 10_000,
    })
    expect(result.trim()).toBe('offline roleplay ok')
  })
})
