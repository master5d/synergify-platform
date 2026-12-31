import type { Env } from '../lib/types'
import { isFeedbackPlace } from '../../../LMS/tochka-sborki/web/lib/feedback-place'

interface FeedbackBody {
  place?: string | null
  lesson: string
  recommend?: string
  impact?: string
  apply?: string
  unclear?: string
  other?: string
  locale?: string
  // Graduate retro (intake LMS#10): before/after, best prompt, plan for the month —
  // same table/handler as module feedback, the free-text "review" reuses `other`.
  retroBefore?: string
  retroAfter?: string
  retroPrompt?: string
  retroPlan?: string
}

export async function handleFeedback(request: Request, env: Env): Promise<Response> {
  let body: FeedbackBody
  try {
    body = await request.json()
  } catch {
    return Response.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  if (!body?.lesson) {
    return Response.json({ error: 'Missing required field: lesson' }, { status: 400 })
  }

  if (body.place != null && !isFeedbackPlace(body.place)) {
    return Response.json({ error: 'Invalid feedback place' }, { status: 400 })
  }

  const values = [
    crypto.randomUUID(),
    body.lesson,
    body.recommend ?? null,
    body.impact ?? null,
    body.apply ?? null,
    body.unclear ?? null,
    body.other ?? null,
    body.locale ?? null,
    Math.floor(Date.now() / 1000),
    body.retroBefore ?? null,
    body.retroAfter ?? null,
    body.retroPrompt ?? null,
    body.retroPlan ?? null,
  ]
  // Old clients never need the schema probe. Do not retry unrelated write failures.
  const place = body.place && await hasPlace(env.DB) ? body.place : null
  if (place) values.push(place)
  await env.DB.prepare(
    `INSERT INTO course_feedback
       (id, lesson, recommend, impact, apply, unclear, other, locale, created_at,
        retro_before, retro_after, retro_prompt, retro_plan${place ? ', place' : ''})
     VALUES (${values.map(() => '?').join(', ')})`,
  ).bind(...values).run()

  return Response.json({ ok: true })
}

async function hasPlace(db: D1Database): Promise<boolean> {
  const { results } = await db.prepare('PRAGMA table_info(course_feedback)').all<{ name: string }>()
  return results.some(column => column.name === 'place')
}

export async function listUnclearFeedback(db: D1Database): Promise<Response> {
  const column = await hasPlace(db) ? 'place' : 'NULL AS place'
  const { results } = await db.prepare(
    `SELECT id, lesson, locale, unclear, ${column} FROM course_feedback
     WHERE trim(unclear) <> '' ORDER BY created_at DESC LIMIT 100`,
  ).all()
  return Response.json(results)
}
