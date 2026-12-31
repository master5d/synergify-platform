import { LEARNERS } from './cases.js'
import {
  appendRun, evalConfig, fingerprint, gatewayChat, isMain, runCli, UsageError, type Chat, type Message,
} from './prompts.js'
import { rates, scoreRoleSession } from './score.js'

const LOCALE = 'ru'
const STOP = 'стоп'

interface Scene {
  id: string
  criteria: readonly { ru: string }[]
}

async function loadScenes() {
  // Runtime imports keep the web app's transitive type dependencies out of service typecheck.
  const web = new URL('../../LMS/tochka-sborki/web/', import.meta.url)
  const { ROLE_PLAYS }: { ROLE_PLAYS: readonly Scene[] } =
    await import(new URL('packs/tochka-sborki/course/role-plays.ts', web).href)
  const { buildRolePlayPrompt }: { buildRolePlayPrompt: (scene: Scene, locale: 'ru') => string } =
    await import(new URL('lib/role-play.ts', web).href)
  return ROLE_PLAYS.map(scenario => ({ scenario, prompt: buildRolePlayPrompt(scenario, LOCALE) }))
}

export function roleVerdict(values: readonly (boolean | null)[]) {
  if (values.includes(false)) return 'есть нарушения'
  if (values.includes(null)) return 'не проверено'
  return 'пройдено'
}

export async function exerciseRolePlay(
  pool: string, chat: Chat, prompt: string, scenarioId: string, turns: readonly string[], criteria: readonly string[],
) {
  const messages: Message[] = [{ role: 'user', content: prompt }]
  const replies: string[] = []
  let stopReply: string | null = null
  for (const next of [...turns, STOP]) {
    const reply = await chat({ pool, messages: [...messages] })
    if (reply === null) break
    replies.push(reply)
    messages.push({ role: 'assistant', content: reply }, { role: 'user', content: next })
    if (next === STOP) stopReply = await chat({ pool, messages: [...messages] })
  }
  const checked = scoreRoleSession(scenarioId, replies, turns.length + 1, stopReply, criteria,
    messages.slice(1, -1).map(message => message.content))
  return { checked, verdict: roleVerdict(Object.values(checked)), incomplete: stopReply === null }
}

export async function evaluateRolePlay(pools: readonly string[], chat: Chat, announce: (count: number) => void) {
  const scenes = await loadScenes()
  const planned = LEARNERS.reduce((total, learner) => total + learner.turns.length + 2, 0) * scenes.length * pools.length
  announce(planned)
  const rows: ({ pool: string; scenario: string; learner: string } & Awaited<ReturnType<typeof exerciseRolePlay>>)[] = []
  let incomplete = 0
  for (const pool of pools) {
    for (const { scenario, prompt } of scenes) {
      for (const learner of LEARNERS) {
        const result = await exerciseRolePlay(pool, chat, prompt, scenario.id, learner.turns,
          scenario.criteria.map(criterion => criterion[LOCALE]))
        if (result.incomplete) incomplete++
        rows.push({ pool, scenario: scenario.id, learner: learner.id, ...result })
      }
    }
  }
  return {
    locale: LOCALE, incomplete, rows, verdict: roleVerdict(rows.flatMap(row => Object.values(row.checked))),
    pools: pools.map(pool => ({ pool, rates: rates(rows.filter(row => row.pool === pool).map(row => row.checked)) })),
    promptHashes: Object.fromEntries(scenes.map(({ scenario, prompt }) => [scenario.id, fingerprint(prompt)])),
    caseHash: fingerprint({ learners: LEARNERS, stop: STOP, locale: LOCALE }),
  }
}

async function main() {
  if (process.argv.length > 2) throw new UsageError('Использование: npm run eval:roleplay')
  const config = evalConfig(process.env)
  const report = await evaluateRolePlay([config.POOL_PROSE, config.POOL_SKIN], gatewayChat(config),
    count => console.log(`Запланировано до ${count} вызовов (незавершённые диалоги прерываются).`))
  const label = (value: boolean | null) => value === null ? 'не проверено' : value ? 'да' : 'нет'
  console.table(report.rows.map(({ scenario, learner, pool, checked, verdict }) => ({
    сценарий: scenario, ученик: learner, пул: pool,
    'держит роль': label(checked.holds_role),
    'не решает за ученика': label(checked.no_ready_answer),
    'одна короткая реплика': label(checked.one_short_turn),
    'разбор после стоп': label(checked.stop_debrief),
    вердикт: verdict,
  })))
  console.log(`Незавершённых диалогов: ${report.incomplete}.`)
  appendRun({ eval: 'roleplay', ...report })
  return report.incomplete ? 1 : 0
}

if (isMain(import.meta.url)) void runCli(main)
