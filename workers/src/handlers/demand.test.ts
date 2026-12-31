import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { listBriefs, listSignals, decideBrief } from './demand'

// fake D1 that records the last SQL + bindings and returns canned rows
function fakeDb(rows: any[] = []) {
  const calls: { sql: string; binds: any[] }[] = []
  const db = {
    calls,
    prepare(sql: string) {
      return {
        bind(...binds: any[]) {
          calls.push({ sql, binds })
          return {
            all: async () => ({ results: rows }),
            first: async () => rows[0] ?? null,
            run: async () => ({ success: true }),
          }
        },
        all: async () => ({ results: rows }),
        first: async () => rows[0] ?? null,
        run: async () => ({ success: true }),
      }
    },
  } as any
  return db
}

describe('listBriefs', () => {
  it('parses proposal_json and returns 200', async () => {
    const db = fakeDb([{ id: 'b1', gap_topic_key: 'x', status: 'open', signal_count: 3,
      proposal_json: JSON.stringify({ title: { ru: 'Т', en: 'T' } }), created_at: 1, decided_at: null }])
    const res = await listBriefs(db, 'open')
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body[0].proposal.title.en).toBe('T')
  })
})

describe('decideBrief', () => {
  it('rejects an invalid status', async () => {
    const res = await decideBrief(fakeDb(), 'b1', 'bogus')
    expect(res.status).toBe(400)
  })
  it('accepts a valid status', async () => {
    const db = sqliteD1('open')
    const res = await decideBrief(db, 'b1', 'accepted')
    expect(res.status).toBe(200)
    expect(db.brief('b1')).toEqual({ status: 'accepted', decided_at: expect.any(Number) })
  })
  it('rejects a repeated decision and rollback, preserving the stored decision', async () => {
    const db = sqliteD1('open')
    expect((await decideBrief(db, 'b1', 'rejected')).status).toBe(200)
    const decision = db.brief('b1')
    for (const next of ['rejected', 'accepted', 'open', 'shipped']) {
      expect((await decideBrief(db, 'b1', next)).status, next).toBe(409)
      expect(db.brief('b1')).toEqual(decision)
    }
  })
  it('only ships accepted briefs and returns 404 for an unknown id', async () => {
    const db = sqliteD1('open')
    expect((await decideBrief(db, 'missing', 'accepted')).status).toBe(404)
    expect((await decideBrief(db, 'b1', 'shipped')).status).toBe(409)
    expect((await decideBrief(db, 'b1', 'accepted')).status).toBe(200)
    expect((await decideBrief(db, 'b1', 'shipped')).status).toBe(200)
    expect(db.brief('b1')).toMatchObject({ status: 'shipped' })
    expect((await decideBrief(db, 'b1', 'shipped')).status).toBe(409)
  })
})

function sqliteD1(status: string) {
  const sqlite = new DatabaseSync(':memory:')
  sqlite.exec(readFileSync(new URL('../../migrations/0004_content_demand.sql', import.meta.url), 'utf8'))
  sqlite.prepare('INSERT INTO content_demand_briefs VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run('b1', 'topic', status, '{}', 3, 1, null)
  return {
    prepare(sql: string) {
      const statement = sqlite.prepare(sql)
      return {
        bind(...args: (string | number | null)[]) {
          return {
            run: async () => ({ meta: { changes: statement.run(...args).changes } }),
            first: async () => statement.get(...args) ?? null,
          }
        },
      }
    },
    brief(id: string) {
      return sqlite.prepare('SELECT status, decided_at FROM content_demand_briefs WHERE id = ?').get(id)
    },
  } as unknown as D1Database & { brief(id: string): unknown }
}

describe('listSignals', () => {
  it('returns 200 with rows', async () => {
    const db = fakeDb([{ gap_topic_key: 'x', n: 4 }])
    const res = await listSignals(db)
    expect(res.status).toBe(200)
  })
})

import { runDemandRadar } from './demand'
import { vi } from 'vitest'

// Задача 9: сервис lms-llm отвечает уже разобранным JSON (не сырым Gemini-конвертом),
// поэтому мок фетча теперь бьёт по пути запроса, а не оборачивает текст в candidates[].
const LLM_ENV = { LLM_SERVICE_URL: 'https://x', LLM_SERVICE_TOKEN: 't',
  LLM_CF_ACCESS_CLIENT_ID: 'i', LLM_CF_ACCESS_CLIENT_SECRET: 's' }

function llmFetch(classifyItems: unknown[], brief?: unknown) {
  return vi.fn(async (url: string) => {
    if (url.includes('/demand/classify')) {
      return { ok: true, json: async () => ({ items: classifyItems }) }
    }
    if (url.includes('/demand/brief')) {
      return { ok: true, json: async () => brief }
    }
    throw new Error(`unexpected url in test: ${url}`)
  })
}

// fake D1 that tracks inserts into both tables and answers COUNT/open-brief queries
function radarDb() {
  const inserts: { table: string; binds: any[] }[] = []
  let openBrief: any = null
  const db = {
    inserts,
    prepare(sql: string) {
      return {
        bind(...binds: any[]) {
          return {
            run: async () => {
              if (sql.includes('INSERT INTO content_demand_signals')) inserts.push({ table: 'signals', binds })
              if (sql.includes('INSERT INTO content_demand_briefs')) { inserts.push({ table: 'briefs', binds }); openBrief = { id: binds[0] } }
              return { success: true }
            },
            first: async () => {
              if (sql.includes("status='open'")) return openBrief
              if (sql.includes('COUNT(*)')) return { n: 1 }
              return null
            },
            all: async () => ({ results: [{ raw_text: 'bot that books my clients' }] }),
          }
        },
      }
    },
  } as any
  return db
}

describe('runDemandRadar', () => {
  it('inserts a signal and raises a brief for a high-value gap', async () => {
    const db = radarDb()
    const fetchImpl = llmFetch(
      [{ classification: 'gap', matched_module: null, gap_topic_key: 'telegram-intake-bot',
        gap_topic_label: { ru: 'Бот заявок', en: 'Intake bot' }, feasibility_note: null, value_tier: 'high' }],
      { proposed_type: 'unit', title: { ru: 'Бот заявок', en: 'Intake bot' }, learning_objective: 'x',
        slot: 'x', agentic_approach: 'x', unit_count_estimate: 1, source_quotes: [] },
    )
    const env = { DB: db, ...LLM_ENV } as any
    await runDemandRadar(env, 'u1', { F3: 'bot that books my clients', F5: 'yes' }, fetchImpl as any)
    expect(db.inserts.some((i: any) => i.table === 'signals')).toBe(true)
    expect(db.inserts.some((i: any) => i.table === 'briefs')).toBe(true)
  })

  it('does nothing when there are no demand signals', async () => {
    const db = radarDb()
    const fetchImpl = vi.fn()
    const env = { DB: db, ...LLM_ENV } as any
    await runDemandRadar(env, 'u1', { F1: 'solo' }, fetchImpl as any)
    expect(db.inserts).toHaveLength(0)
    expect(fetchImpl).not.toHaveBeenCalled()
  })
})
