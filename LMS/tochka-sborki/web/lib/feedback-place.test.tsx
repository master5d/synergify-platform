import { expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { FeedbackRow } from '@/app/admin/content-demand/content-demand-client'
import { feedbackHref, phaseStep, unclearPayload } from './feedback-place'
import { pagePath } from './base-path'

it('submits only the question and its public location, even in a preview', () => {
  const fields = new FormData()
  fields.set('unclear', '  Why?  ')
  fields.set('data-src', 'local.mdx:17')
  const lesson = '01-intro/u2-test'
  expect(unclearPayload(lesson, 'en', fields)).toEqual({
    lesson, locale: 'en', unclear: 'Why?', place: '01-intro/u2-test#lesson-start',
  })
  fields.set('section', 'section-8')
  expect(unclearPayload(lesson, 'en', fields)?.place).toBe('01-intro/u2-test#section-8')
  expect(unclearPayload(lesson, 'ru', fields, 4)).toEqual({
    lesson, locale: 'ru', unclear: 'Why?', place: '01-intro/u2-test#phase-4',
  })
  fields.set('section', 'local.mdx:17')
  expect(unclearPayload(lesson, 'en', fields)).toBeNull()
})

it('links to the selected phase in the right locale, using a zero-based wizard step', () => {
  const place = '01-intro/u2-test#phase-3'
  expect(feedbackHref(place, 'en')).toBe('/en/lessons/01-intro/u2-test/#phase-3')
  expect(phaseStep('#phase-3')).toBe(2)
  expect(phaseStep('#phase-5')).toBeNull()
  expect(phaseStep('#section-1')).toBeNull()
  expect(feedbackHref('01-intro/u2-test#section-8', 'ru')).toBe('/lessons/01-intro/u2-test/#section-8')
  expect(feedbackHref(null, 'ru')).toBeNull()
})

it('escapes feedback and never builds links from untrusted paths or markup', () => {
  const row = { id: 'a', lesson: '<b>title</b>', unclear: '<script>bad</script>', locale: 'en' }
  for (const place of ['javascript:bad', '01-a/..#phase-1', '01-a/u1#phase-2" onclick="bad', null]) {
    const html = renderToStaticMarkup(<FeedbackRow row={{ ...row, place }} />)
    expect(html).not.toContain('href=')
    expect(html).toContain('&lt;script&gt;bad&lt;/script&gt;')
    expect(html).toContain('&lt;b&gt;title&lt;/b&gt;')
  }
  const html = renderToStaticMarkup(<FeedbackRow row={{ ...row, place: '01-a/u1#phase-2' }} />)
  expect(html).toContain(`href="${pagePath('/en/lessons/01-a/u1/#phase-2')}"`)
})
