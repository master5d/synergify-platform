import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { encodeTaskRouteAnswer } from '@/lib/intake/task-route'
import { TASK_ROUTES, requestTaskRoute } from '@/lib/intake/task-route-content'
import { TaskRouteCard } from './task-route-card'

const course = vi.hoisted(() => ({ progressKey: 'tochka-sborki' }))
vi.mock('@/lib/course', () => ({ COURSE: course }))
vi.mock('@/lib/intake/task-route-content', async importOriginal => {
  const original = await importOriginal<typeof import('@/lib/intake/task-route-content')>()
  const label = { ru: 'План выставки', en: 'Exhibition plan' }
  return {
    ...original, requestTaskRoute: vi.fn(),
    TASK_ROUTES: [{
      key: 'exhibit', roles: ['creator'], title: label, summary: label,
      check: { unit: 'intro/check' }, steps: [], classifierHint: '',
      falseRoad: { title: label, why: label }, result: label,
    }],
  }
})

const cases = {
  ru: {
    heading: 'Что можно поручить агенту?',
    examples: [/письма без ответа.*черновик/i, /переписки.*встреч.*календар/i,
      /созвона.*решения.*сроки/i, /голосов.*заметк/i, /таблиц.*если.*доставк/i,
      /справк.*перед встречей/i, /интервью.*цитат/i,
      /только при уверенности выше 90 %.*90 % и ниже.*решает человек/i],
  },
  en: {
    heading: 'What can I ask an agent to do?',
    examples: [/unanswered emails.*draft/i, /messages.*meeting.*calendar/i,
      /call.*decisions.*deadlines/i, /voice.*note/i, /spreadsheet.*if.*delivery/i,
      /brief.*before.*meeting/i, /interview.*quote/i,
      /only when confidence is above 90%.*90% or below.*person decides/i],
  },
}

describe.each(['ru', 'en'] as const)('TaskRouteCard gallery (%s)', locale => {
  const { heading, examples } = cases[locale]
  function render(selected = false) {
    const text = 'Arrange the blue exhibits'
    const choice = encodeTaskRouteAnswer({ key: 'exhibit', source: 'manual', text })
    const answers = { V_OUTCOME: text, ...(selected ? { V_TASK_ROUTE: [...choice] } : {}) }
    const onChange = vi.fn()
    const html = renderToStaticMarkup(<TaskRouteCard locale={locale} answers={answers} onChange={onChange} />)
    expect(answers).toEqual(selected ? { V_OUTCOME: text, V_TASK_ROUTE: choice } : { V_OUTCOME: text })
    expect(onChange).not.toHaveBeenCalled()
    expect(requestTaskRoute).not.toHaveBeenCalled()
    expect(html).toContain(text)
    if (selected) expect(html.match(/<h2[^>]*>(.*?)<\/h2>/)?.[1]).toBe(TASK_ROUTES[0].title[locale])
    return html
  }

  it('renders distinct everyday tasks with a strict handoff threshold', () => {
    const cards = Array.from(render().matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/g), m => m[1].replace(/<[^>]*>/g, ''))
    expect(cards.length).toBeGreaterThanOrEqual(8)
    expect(cards.length).toBeLessThanOrEqual(12)
    expect(new Set(cards).size).toBe(cards.length)
    for (const pattern of examples) expect(cards).toContainEqual(expect.stringMatching(pattern))
    expect(cards.join(' ')).not.toMatch(locale === 'en' ? /[а-яё]/i : /[a-z]/i)
  })

  it.each([false, true])('keeps a named native disclosure separate from answers (selected=%s)', selected => {
    const gallery = render(selected).match(/<details\b[\s\S]*?<\/details>/)?.[0]
    expect(gallery).toMatch(/^<details[^>]*><summary[^>]*>/)
    expect(gallery).toContain(`>${heading}</summary>`)
    expect(gallery).not.toMatch(/Arrange the blue exhibits|<(input|textarea|select|button|a)\b|tabindex="-1"/i)
  })

  it('keeps a manual choice when the draft changes and escapes the new text', () => {
    const route = encodeTaskRouteAnswer({ key: 'exhibit', source: 'manual', text: 'Old draft' })
    const answers = { V_OUTCOME: '  <Blue> & зелёный  ', V_TASK_ROUTE: [...route] }
    const onChange = vi.fn()
    const html = renderToStaticMarkup(<TaskRouteCard locale={locale} answers={answers} onChange={onChange} />)
    expect(html).toContain('&lt;Blue&gt; &amp; зелёный')
    expect(html).toContain(TASK_ROUTES[0].title[locale])
    expect(html).toContain(heading)
    expect(html).not.toContain('Old draft')
    expect(answers).toEqual({ V_OUTCOME: '  <Blue> & зелёный  ', V_TASK_ROUTE: route })
    expect(onChange).not.toHaveBeenCalled()
  })

  it('omits the disclosure in another pack even with a route', () => {
    course.progressKey = 'living-practice'
    try {
      expect(render(true)).not.toMatch(/<details|90%|90 %/)
    } finally {
      course.progressKey = 'tochka-sborki'
    }
  })
})
