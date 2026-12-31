import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { appendFileSync, readFileSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { runInNewContext } from 'node:vm'
import ts from 'typescript'
import { loadEnv } from '../src/config.js'
import { GATEWAY_TIMEOUT_MS, MAX_TOKENS } from '../src/gateway.js'
import { INTEREST_TEMPERATURE, INTEREST_TIMEOUT_MS } from '../src/interest.js'
import { PROMPT_CASES, type PromptCase } from './cases.js'
import { compare, type Pair } from './noise.js'
import { scorePrompt } from './score.js'

const SOURCE_PATH = 'llm-service/src/prompts.ts'
const repo = fileURLToPath(new URL('../../', import.meta.url))
type Builders = Pick<typeof import('../src/prompts.js'),
  'buildProsePrompt' | 'buildSkinPrompt' | 'buildDemandClassifyPrompt' | 'buildBriefPrompt' | 'buildInterestExamplePrompt'>
const BUILDERS: readonly (keyof Builders)[] = [
  'buildProsePrompt', 'buildSkinPrompt', 'buildDemandClassifyPrompt', 'buildBriefPrompt', 'buildInterestExamplePrompt',
]

export class UsageError extends Error {}

export function readGitPrompts(ref: string) {
  if (!/^[a-zA-Z0-9_][a-zA-Z0-9_./-]*$/.test(ref) || ref.includes('..')) {
    throw new UsageError('Укажите --base с именем ветки, тега или хэшем коммита без выражений Git.')
  }
  const git = (...args: string[]) => execFileSync('git', args, {
    cwd: repo, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 10_000,
  })
  try {
    git('check-ref-format', '--allow-onelevel', ref)
    const commit = git('rev-parse', '--verify', '--end-of-options', ref + '^{commit}').trim()
    if (!/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(commit)) throw new Error()
    return { commit, source: git('cat-file', 'blob', commit + ':' + SOURCE_PATH) }
  } catch {
    throw new UsageError('Git не смог прочитать prompts.ts по указанной ссылке.')
  }
}

export function loadBuilders(source: string): Builders {
  const ast = ts.createSourceFile('prompts.ts', source, ts.ScriptTarget.ES2022, true)
  for (const node of ast.statements) {
    if ((ts.isImportDeclaration(node) && !node.importClause?.isTypeOnly) ||
        (ts.isExportDeclaration(node) && node.moduleSpecifier && !node.isTypeOnly) ||
        ts.isImportEqualsDeclaration(node)) {
      throw new UsageError('Для eval файл prompts.ts должен иметь только импорты типов.')
    }
  }
  const result = ts.transpileModule(source, {
    fileName: 'prompts.ts', compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    reportDiagnostics: true,
  })
  if (result.diagnostics?.some(d => d.category === ts.DiagnosticCategory.Error)) {
    throw new UsageError('Не удалось скомпилировать prompts.ts.')
  }
  const exports: Partial<Builders> = Object.create(null)
  try {
    runInNewContext(result.outputText, { exports }, {
      timeout: 1000, contextCodeGeneration: { strings: false, wasm: false },
    })
  } catch {
    throw new UsageError('Не удалось выполнить prompts.ts.')
  }
  if (!BUILDERS.every(key => typeof exports[key] === 'function')) {
    throw new UsageError('В prompts.ts отсутствует один из сборщиков eval.')
  }
  return exports as Builders
}

export function fingerprint(value: unknown): string {
  const serialized = typeof value === 'string' ? value : JSON.stringify(value, (_, item: unknown) =>
    item instanceof RegExp ? { pattern: item.source, flags: item.flags } : item)
  return createHash('sha256').update(serialized).digest('hex')
}

export function evalConfig(env: NodeJS.ProcessEnv) {
  for (const name of ['GATEWAY_URL', 'GATEWAY_API_KEY'] as const) {
    if (!env[name]?.trim()) throw new UsageError(`Задайте ${name} в окружении.`)
  }
  let url: URL
  try { url = new URL(env.GATEWAY_URL!) } catch { throw new UsageError('GATEWAY_URL должен быть адресом HTTP(S).') }
  if (!url || !['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash) {
    throw new UsageError('GATEWAY_URL должен быть адресом HTTP(S) без логина, параметров и фрагмента.')
  }
  // Source pool aliases from service defaults. The server API token is unused by eval.
  return loadEnv({
    GATEWAY_URL: url.href.replace(/\/+$/, ''),
    GATEWAY_API_KEY: env.GATEWAY_API_KEY!.trim(),
    API_TOKEN: 'unused-by-eval',
  })
}

type Config = ReturnType<typeof evalConfig>
export type Message = { role: 'user' | 'assistant'; content: string }
export interface ChatRequest {
  pool: string
  messages: readonly Message[]
  temperature?: number
  timeoutMs?: number
}
export type Chat = (request: ChatRequest) => Promise<string | null>

export function gatewayChat(env: Config, fetchImpl = fetch): Chat {
  return async ({ pool, messages, temperature = 0.8, timeoutMs = GATEWAY_TIMEOUT_MS }) => {
    try {
      const response = await fetchImpl(`${env.GATEWAY_URL}/chat/completions`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${env.GATEWAY_API_KEY}`,
          'x-sovern-agent': 'lms-llm-eval',
        },
        redirect: 'error',
        signal: AbortSignal.timeout(timeoutMs),
        body: JSON.stringify({ model: pool, messages, temperature, max_tokens: MAX_TOKENS }),
      })
      if (!response.ok) {
        await response.body?.cancel()
        return null
      }
      const data = await response.json() as { choices?: { message?: { content?: unknown } }[] }
      const content = data?.choices?.[0]?.message?.content
      return typeof content === 'string' ? content : null
    } catch {
      return null
    }
  }
}

export function appendRun(record: Record<string, unknown>) {
  appendFileSync(new URL('runs.jsonl', import.meta.url),
    JSON.stringify({ ...record, date: new Date().toISOString() }) + '\n', 'utf8')
}

export function isMain(url: string) {
  return !!process.argv[1] && pathToFileURL(process.argv[1]).href === url
}

export async function runCli(main: () => Promise<number>) {
  try {
    process.exitCode = await main()
  } catch (error) {
    console.error(error instanceof UsageError ? error.message : 'Ошибка eval. Проверьте доступность файлов и корректность сборщиков.')
    process.exitCode = error instanceof UsageError ? 2 : 1
  }
}

export function parsePromptArgs(args: readonly string[]) {
  let base = ''
  let repeats = 5
  const seen = new Set<string>()
  for (let i = 0; i < args.length; i += 2) {
    const [flag, value] = [args[i], args[i + 1]]
    if (seen.has(flag) || !value || (flag !== '--base' && flag !== '--repeats')) {
      throw new UsageError('Использование: npm run eval:prompts -- --base <git-ref> [--repeats <1–50>]')
    }
    seen.add(flag)
    if (flag === '--base') base = value
    else {
      if (!/^\d+$/.test(value) || Number(value) < 1 || Number(value) > 50) {
        throw new UsageError('--repeats должен быть целым от 1 до 50.')
      }
      repeats = Number(value)
    }
  }
  if (!base) throw new UsageError('Укажите --base <git-ref>.')
  return { base, repeats }
}

function render(test: PromptCase, builder: Builders, config: Config) {
  switch (test.kind) {
    case 'prose': return { pool: config.POOL_PROSE, prompt: builder.buildProsePrompt(test.input) }
    case 'skin': return { pool: config.POOL_SKIN, prompt: builder.buildSkinPrompt(test.film, test.choices) }
    case 'demand': return { pool: config.POOL_DEMAND_CLASSIFY, prompt: builder.buildDemandClassifyPrompt(test.signals, test.catalog) }
    case 'brief': return { pool: config.POOL_DEMAND_BRIEF, prompt: builder.buildBriefPrompt(test.label, test.quotes, test.catalog) }
    case 'interest': return {
      pool: config.POOL_INTEREST, prompt: builder.buildInterestExamplePrompt(test.source, test.interest, test.language),
      temperature: INTEREST_TEMPERATURE, timeoutMs: INTEREST_TIMEOUT_MS,
    }
  }
}

export async function comparePrompts(options: {
  base: string; current: string; config: Config; repeats: number; chat: Chat;
  announce: (count: number) => void
}) {
  const base = loadBuilders(options.base)
  const current = loadBuilders(options.current)
  const cases = PROMPT_CASES.map(test => {
    const baseline = render(test, base, options.config)
    const candidate = render(test, current, options.config)
    return { test, baseline, candidate, identical: baseline.prompt === candidate.prompt }
  })
  options.announce(options.repeats * cases.reduce((n, test) => n + (test.identical ? 1 : 2), 0))
  const groups = new Map<string, { pairs: Pair[]; names: Set<string>; missing: number; identical: boolean }>()
  const allPairs: Pair[] = []
  const allNames = new Set<string>()
  let missing = 0
  function call({ prompt, ...params }: ReturnType<typeof render>) {
    return options.chat({ ...params, messages: [{ role: 'user', content: prompt }] })
  }
  for (const { test, baseline, candidate, identical } of cases) {
    const group = groups.get(baseline.pool) ?? { pairs: [], names: new Set<string>(), missing: 0, identical: true }
    groups.set(baseline.pool, group)
    group.identical &&= identical
    for (const name of Object.keys(scorePrompt(test, ''))) {
      group.names.add(name)
      allNames.add(name)
    }
    for (let repeat = 0; repeat < options.repeats; repeat++) {
      let oldText: string | null
      let newText: string | null
      if (identical) oldText = newText = await call(baseline)
      else if (repeat % 2 === 0) {
        oldText = await call(baseline)
        newText = await call(candidate)
      } else {
        newText = await call(candidate)
        oldText = await call(baseline)
      }
      if (oldText === null || newText === null) {
        missing++
        group.missing++
        continue
      }
      const pair = { base: scorePrompt(test, oldText), current: scorePrompt(test, newText) }
      allPairs.push(pair)
      group.pairs.push(pair)
    }
  }
  const identical = cases.every(test => test.identical)
  const comparisons = allNames.size + 1 +
    [...groups.values()].reduce((count, group) => count + group.names.size + 1, 0)
  const report = compare(allPairs, [...allNames], options.repeats, identical, missing, comparisons)
  return {
    ...report,
    pools: [...groups].map(([pool, group]) => ({
      pool, ...compare(group.pairs, [...group.names], options.repeats, group.identical, group.missing, comparisons),
    })),
    promptHashes: {
      base: fingerprint(options.base), current: fingerprint(options.current),
      renderedBase: fingerprint(cases.map(test => test.baseline.prompt)),
      renderedCurrent: fingerprint(cases.map(test => test.candidate.prompt)),
    },
    caseHash: fingerprint(PROMPT_CASES),
  }
}

async function main() {
  const { base, repeats } = parsePromptArgs(process.argv.slice(2))
  const config = evalConfig(process.env)
  const baseline = readGitPrompts(base)
  const current = readFileSync(new URL('../src/prompts.ts', import.meta.url), 'utf8')
  const report = await comparePrompts({
    base: baseline.source, current, repeats, config, chat: gatewayChat(config),
    announce: count => console.log(`Запланировано вызовов: ${count}.`),
  })
  const percent = (fraction: number | null) => fraction === null ? 'не проверено' : (fraction * 100).toFixed(1) + '%'
  for (const row of [{ pool: 'все пулы', ...report }, ...report.pools]) {
    const table = Object.entries({ 'все проверки': row.overall, ...row.checks }).map(([check, metric]) => ({
      проверка: check,
      база: percent(metric.base),
      рабочая: percent(metric.current),
      пар: metric.checked,
      'дельта, п.п.': metric.delta === null ? '—' : (metric.delta * 100).toFixed(1),
      'порог, п.п.': metric.noise === null ? '—' : (metric.noise * 100).toFixed(1),
      вердикт: metric.verdict,
    }))
    console.log(`${row.pool} · ${row.overall.verdict} · пар не проверено: ${row.missingPairs}`)
    console.table(table)
  }
  appendRun({ eval: 'prompts', baseCommit: baseline.commit, repeats, ...report })
  return report.missingPairs ? 1 : 0
}

if (isMain(import.meta.url)) void runCli(main)
