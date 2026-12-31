// Authoritative learner counts for the owner-gated admin + lesson drop-off funnel.
import { loadSpacedReviewStats } from '../lib/check-reviews'
import lessonOrder from '../lib/lesson-order.generated.json'

// Сколько дней без активности в курсе считается «бросил»: последний завершённый
// урок такого ученика идёт в dropoff. Совпадает с LAPSE_SEC из lib/nudge-policy
// (14 дней) — там, где бот перестаёт напоминать, ученик и в статистике ушёл.
export const STALL_DAYS = 14

export interface FunnelRow { module: string; unit: string | null; reached: number; completed: number }
export interface DropoffRow { course: string; module: string | null; unit: string | null; stalled: number }
interface SourceFunnelRow {
  source: string | null
  registered: number
  started: number
  moduleOne: number
  completed: number
  other?: true
}

// lesson_slug — «модуль» или «модуль/юнит»; плоские уроки (cheatsheet…) — как модуль без юнита.
function splitSlug(slug: string): { module: string; unit: string | null } {
  const i = slug.indexOf('/')
  return i < 0 ? { module: slug, unit: null } : { module: slug.slice(0, i), unit: slug.slice(i + 1) }
}

// Сравнение посегментно и численно (u10 после u2); без номера — в конец, по алфавиту.
const collator = new Intl.Collator('en', { numeric: true })
function segKey(seg: string): [number, string] {
  return /^[a-z]*\d/i.test(seg) ? [0, seg] : [1, seg]
}
function compareNumberedSlugs(a: string, b: string): number {
  const as = a.split('/'), bs = b.split('/')
  for (let i = 0; i < Math.max(as.length, bs.length); i++) {
    if (as[i] === undefined) return -1          // модуль раньше своих юнитов
    if (bs[i] === undefined) return 1
    const [ag, av] = segKey(as[i]), [bg, bv] = segKey(bs[i])
    if (ag !== bg) return ag - bg
    const c = collator.compare(av, bv)
    if (c !== 0) return c
  }
  return 0
}

// Assign known units to the natural sort positions of the pack's unit slugs,
// in _meta.json order. Unknown slugs keep their natural position, including
// when they appear between known units. One sort key per slug keeps ties transitive.
const lessonSortKeys = new Map<string, Map<string, string>>()
for (const [course, modules] of Object.entries(lessonOrder)) {
  const keys = new Map<string, string>()
  for (const [module, units] of Object.entries(modules)) {
    const slugs = units.map(unit => `${module}/${unit}`)
    const slots = [...slugs].sort(compareNumberedSlugs)
    slugs.forEach((slug, index) => keys.set(slug, slots[index]))
  }
  lessonSortKeys.set(course, keys)
}

export function compareLessonSlugs(a: string, b: string, course: string): number {
  const keys = lessonSortKeys.get(course)
  return compareNumberedSlugs(keys?.get(a) ?? a, keys?.get(b) ?? b)
}

const SOURCE_LIMIT = 10
const sourceFunnelCatalog = JSON.stringify(Object.fromEntries(
  Object.entries(lessonOrder).map(([course, modules]) =>
    [course, Object.entries(modules).map(([slug, units]) => ({ slug, units }))]),
))

async function loadSourceFunnel(db: D1Database): Promise<Record<string, SourceFunnelRow[]>> {
  // Registration is shared across courses. Progress is counted once per registered user and course.
  const { results } = await db.prepare(
    `WITH modules AS (
       SELECT pack.key AS course, m.key AS position,
              json_extract(m.value, '$.slug') AS slug,
              json_extract(m.value, '$.units') AS units,
              json_array_length(m.value, '$.units') AS unit_count
       FROM json_each(?) pack, json_each(pack.value) m
     ), courses AS (
       SELECT course, COUNT(*) AS module_count FROM modules GROUP BY course
     ), lessons AS (
       SELECT course, position, unit_count, slug AS lesson_slug, 1 AS whole_module FROM modules
       UNION ALL
       SELECT course, position, unit_count, slug || '/' || unit.value, 0
       FROM modules, json_each(modules.units) unit
     ), progress_by_module AS (
       SELECT p.user_id, p.course, l.position,
              MAX(CASE WHEN p.completed_at IS NOT NULL AND l.whole_module = 1 THEN 1 ELSE 0 END) AS legacy_done,
              COUNT(DISTINCT CASE WHEN p.completed_at IS NOT NULL AND l.whole_module = 0 THEN l.lesson_slug END) AS units_done,
              MAX(l.unit_count) AS unit_count
       FROM progress p
       JOIN courses c ON c.course = p.course
       LEFT JOIN lessons l ON l.course = p.course AND l.lesson_slug = p.lesson_slug
       GROUP BY p.user_id, p.course, l.position
     ), progress_by_user AS (
       SELECT user_id, course,
              MAX(CASE WHEN position = 0 AND done THEN 1 ELSE 0 END) AS module_one,
              SUM(done) AS modules_done
       FROM (
         SELECT user_id, course, position,
                CASE WHEN legacy_done OR (unit_count > 0 AND units_done = unit_count)
                     THEN 1 ELSE 0 END AS done
         FROM progress_by_module
       )
       GROUP BY user_id, course
     ), registered AS (
       SELECT NULLIF(TRIM(source), '') AS source, COUNT(*) AS registered
       FROM users GROUP BY NULLIF(TRIM(source), '')
     ), milestones AS (
       SELECT p.course, NULLIF(TRIM(u.source), '') AS source, COUNT(*) AS started,
              SUM(p.module_one) AS moduleOne,
              SUM(CASE WHEN p.modules_done = c.module_count THEN 1 ELSE 0 END) AS completed
       FROM progress_by_user p
       JOIN users u ON u.id = p.user_id
       JOIN courses c ON c.course = p.course
       GROUP BY p.course, NULLIF(TRIM(u.source), '')
     )
     SELECT c.course, r.source, r.registered, COALESCE(m.started, 0) AS started,
            COALESCE(m.moduleOne, 0) AS moduleOne, COALESCE(m.completed, 0) AS completed
     FROM courses c CROSS JOIN registered r
     LEFT JOIN milestones m ON m.course = c.course AND m.source IS r.source
     ORDER BY c.course, r.registered DESC, r.source`
  ).bind(sourceFunnelCatalog).all<SourceFunnelRow & { course: string }>()

  const funnel: Record<string, SourceFunnelRow[]> = {}
  const named = new Map<string, number>()
  const other = new Map<string, SourceFunnelRow>()
  for (const { course, ...row } of results ?? []) {
    const rows = funnel[course] ??= []
    const count = named.get(course) ?? 0
    if (row.source === null || count < SOURCE_LIMIT) {
      rows.push(row)
      if (row.source !== null) named.set(course, count + 1)
      continue
    }
    const tail = other.get(course) ?? { source: null, other: true, registered: 0, started: 0, moduleOne: 0, completed: 0 }
    tail.registered += row.registered
    tail.started += row.started
    tail.moduleOne += row.moduleOne
    tail.completed += row.completed
    other.set(course, tail)
  }
  for (const [course, row] of other) funnel[course].push(row)
  return funnel
}

export async function getStats(
  db: D1Database,
  nowSec = Math.floor(Date.now() / 1000),
  opts: { spacedReview?: boolean } = {},
): Promise<Response> {
  const count = async (sql: string): Promise<number> =>
    (await db.prepare(sql).first<{ c: number }>())?.c ?? 0

  const total = await count('SELECT COUNT(*) AS c FROM users')
  const learners = await count('SELECT COUNT(DISTINCT user_id) AS c FROM progress')
  const intakeCompleted = await count("SELECT COUNT(*) AS c FROM intake_profiles WHERE status = 'completed'")
  // Зарегистрированы, но ни одной строки прогресса (ни в одном курсе).
  const notStarted = await count(
    'SELECT COUNT(*) AS c FROM users u WHERE NOT EXISTS (SELECT 1 FROM progress p WHERE p.user_id = u.id)'
  )

  // Воронка: один проход по progress. PK (user_id, lesson_slug) → COUNT(*) = число учеников.
  const funnelRows = (await db.prepare(
    `SELECT course, lesson_slug, COUNT(*) AS reached,
            SUM(CASE WHEN completed_at IS NOT NULL THEN 1 ELSE 0 END) AS completed
     FROM progress GROUP BY course, lesson_slug`
  ).all<{ course: string; lesson_slug: string; reached: number; completed: number }>()).results ?? []

  const bySlug: Record<string, { slug: string; row: FunnelRow }[]> = {}
  for (const r of funnelRows) {
    ;(bySlug[r.course] ??= []).push({
      slug: r.lesson_slug,
      row: { ...splitSlug(r.lesson_slug), reached: r.reached, completed: r.completed ?? 0 },
    })
  }
  const funnel: Record<string, FunnelRow[]> = {}
  for (const course of Object.keys(bySlug).sort()) {
    funnel[course] = bySlug[course].sort((a, b) => compareLessonSlugs(a.slug, b.slug, course)).map(x => x.row)
  }

  // Dropoff: ученики, неактивные в курсе дольше STALL_DAYS, сгруппированы по последнему
  // (по времени) завершённому уроку. NULL — начал, но ничего не завершил.
  // Ничья по completed_at разрешается детерминированно (больший слаг).
  const stallRows = (await db.prepare(
    `WITH per_user AS (
       SELECT user_id, course,
              MAX(MAX(viewed_at, COALESCE(completed_at, 0))) AS last_active,
              MAX(completed_at) AS last_done_at
       FROM progress GROUP BY user_id, course
     )
     SELECT u.course AS course,
            (SELECT p.lesson_slug FROM progress p
              WHERE p.user_id = u.user_id AND p.course = u.course AND p.completed_at = u.last_done_at
              ORDER BY p.lesson_slug DESC LIMIT 1) AS last_done,
            COUNT(*) AS stalled
     FROM per_user u
     WHERE u.last_active < ?
     GROUP BY u.course, last_done`
  ).bind(nowSec - STALL_DAYS * 24 * 60 * 60)
    .all<{ course: string; last_done: string | null; stalled: number }>()).results ?? []

  const dropoff: DropoffRow[] = stallRows
    .map(r => ({ r, ...(r.last_done == null ? { module: null, unit: null } : splitSlug(r.last_done)) }))
    .sort((a, b) =>
      b.r.stalled - a.r.stalled
      || a.r.course.localeCompare(b.r.course)
      || (a.r.last_done == null ? -1 : b.r.last_done == null ? 1 : compareLessonSlugs(a.r.last_done, b.r.last_done, a.r.course)))
    .map(({ r, module, unit }) => ({ course: r.course, module, unit, stalled: r.stalled }))

  // Стоп-критерий пилота интервального повтора — только при включённом флаге: до миграции 0022 таблицы нет.
  const spacedReview = opts.spacedReview ? await loadSpacedReviewStats(db, nowSec) : undefined
  const sourceFunnel = await loadSourceFunnel(db)

  return Response.json({ total, learners, intakeCompleted, notStarted, stallDays: STALL_DAYS, funnel, dropoff, spacedReview, sourceFunnel })
}
