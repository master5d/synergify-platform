import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import worker from '../index'
import { handleFeedback, listUnclearFeedback } from './feedback'
import type { Env } from '../lib/types'

type DbCall = { sql: string; binds: unknown[] }

function makeEnv(opts: { calls?: DbCall[] } = {}): Env {
  const DB = {
    prepare: (sql: string) => ({
      bind: (...binds: unknown[]) => {
        opts.calls?.push({ sql, binds })
        return { run: async () => ({ success: true }) }
      },
    }),
  } as unknown as D1Database
  return {
    DB,
    WORKER_JWT_SECRET: 'test-secret',
  } as Env
}

function req(body: unknown) {
  return new Request('https://ai.synergify.com/api/feedback', {
    method: 'POST',
    body: JSON.stringify(body),
    headers: { 'Content-Type': 'application/json' },
  })
}

const feedbackInsert = (calls: DbCall[]) => calls.find(c => /INSERT INTO course_feedback/.test(c.sql))

describe('feedback places', () => {
  it.each(['', 3, {}, ['phase-1'], '01-intro/u1#phase-0', '01-intro/u1#phase-5',
    '01-intro/u1#section-0', '01-intro/u1#<b>', '../u1#phase-2', 'file.mdx:8',
    '01-intro/u1#phase-1?x', '01-intro/' + 'x'.repeat(160) + '#phase-1',
  ])('rejects invalid place %j before writing', async place => {
    const calls: DbCall[] = []
    const response = await handleFeedback(req({ lesson: 'intro', place }), makeEnv({ calls }))
    expect(response.status).toBe(400)
    expect(calls).toEqual([])
  })

  it('keeps the demand feedback route owner-only', async () => {
    const response = await worker.fetch(new Request('https://example.com/api/admin/content-demand/feedback'),
      makeEnv(), {} as ExecutionContext)
    expect(response.status).toBe(401)
  })

  it('reads and writes both clients across the nullable migration, without exposing survey answers', async () => {
    const sqlite = new DatabaseSync(':memory:')
    function migrate(name: string) {
      sqlite.exec(readFileSync(new URL(`../../migrations/${name}.sql`, import.meta.url), 'utf8'))
    }
    const DB = {
      prepare(sql: string) {
        const stmt = sqlite.prepare(sql)
        return {
          all: async () => ({ results: stmt.all() }),
          bind: (...args: (string | number | null)[]) => ({ run: async () => stmt.run(...args) }),
        }
      },
    } as unknown as D1Database
    const env = { ...makeEnv(), DB }
    const old = { lesson: 'Intro', unclear: 'old', other: 'private' }
    const placed = { lesson: '01-intro/u1', unclear: 'why?', place: '01-intro/u1#phase-3', locale: 'en' }
    try {
      migrate('0013_course_feedback')
      migrate('0017_course_feedback_retro')
      for (const body of [old, placed]) expect((await handleFeedback(req(body), env)).status).toBe(200)
      const before = await (await listUnclearFeedback(DB)).json()
      expect(before).toHaveLength(2)
      expect(before).toContainEqual({ id: expect.any(String), lesson: 'Intro', unclear: 'old', place: null, locale: null })
      expect(before).toContainEqual({ ...placed, id: expect.any(String), place: null })

      migrate('0024_course_feedback_place')
      const prose = { ...placed, place: '01-intro/u1#section-12' }
      for (const body of [old, placed, prose, { lesson: 'graduate-retro', other: 'retro' }]) {
        expect((await handleFeedback(req(body), env)).status).toBe(200)
      }
      const after = await (await listUnclearFeedback(DB)).json()
      expect(after).toHaveLength(5)
      expect(after).toEqual(expect.arrayContaining([...before, { ...placed, id: expect.any(String) },
        { ...prose, id: expect.any(String) }]))
    } finally {
      sqlite.close()
    }
  })
})

describe('handleFeedback', () => {
  it('returns 400 and writes nothing when lesson is missing', async () => {
    const calls: DbCall[] = []
    const res = await handleFeedback(req({ recommend: '5' }), makeEnv({ calls }))
    expect(res.status).toBe(400)
    expect(feedbackInsert(calls)).toBeUndefined()
  })

  it('persists a full payload to course_feedback and returns 200', async () => {
    const calls: DbCall[] = []
    const res = await handleFeedback(
      req({ lesson: '01-introduction', recommend: '5', impact: '4', apply: '5', unclear: 'x', other: 'y', locale: 'ru' }),
      makeEnv({ calls }),
    )
    expect(res.status).toBe(200)
    const ins = feedbackInsert(calls)
    expect(ins).toBeDefined()
    expect(ins!.binds).toContain('01-introduction')
  })

  it('persists a skippable (lesson-only) payload and returns 200', async () => {
    const calls: DbCall[] = []
    const res = await handleFeedback(req({ lesson: '01-introduction' }), makeEnv({ calls }))
    expect(res.status).toBe(200)
    expect(feedbackInsert(calls)).toBeDefined()
  })

  it('persists graduate-retro fields (before/after, prompt, plan) alongside the review in `other`', async () => {
    const calls: DbCall[] = []
    const res = await handleFeedback(
      req({
        lesson: 'graduate-retro',
        other: 'review text',
        locale: 'ru',
        retroBefore: 'copy-paste from ChatGPT',
        retroAfter: 'agents with MCP and hooks',
        retroPrompt: 'best prompt of the course',
        retroPlan: 'ship one automation a week',
      }),
      makeEnv({ calls }),
    )
    expect(res.status).toBe(200)
    const ins = feedbackInsert(calls)
    expect(ins).toBeDefined()
    expect(ins!.binds).toContain('graduate-retro')
    expect(ins!.binds).toContain('copy-paste from ChatGPT')
    expect(ins!.binds).toContain('agents with MCP and hooks')
    expect(ins!.binds).toContain('best prompt of the course')
    expect(ins!.binds).toContain('ship one automation a week')
    expect(ins!.binds).toContain('review text')
  })

  it('retro fields default to null when omitted (module feedback unaffected)', async () => {
    const calls: DbCall[] = []
    await handleFeedback(req({ lesson: '01-introduction', recommend: '5' }), makeEnv({ calls }))
    const ins = feedbackInsert(calls)!
    const sql = ins.sql
    const retroBeforeIdx = sql.match(/\(([^)]+)\)/)![1].split(',').map(s => s.trim()).indexOf('retro_before')
    expect(ins.binds[retroBeforeIdx]).toBeNull()
  })
})
