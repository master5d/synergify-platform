import { existsSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it, vi } from 'vitest'
import Care from '../../app/care/page'
import RussianCare from '../../app/ru/care/page'
import sitemap from '../../app/sitemap'

async function renderMasters() {
  expect(existsSync('app/masters/page.tsx'), 'English masters route').toBe(true)
  expect(existsSync('app/ru/masters/page.tsx'), 'Russian masters route').toBe(true)
  const { default: English } = await import('../../app/masters/page')
  const { default: Russian } = await import('../../app/ru/masters/page')
  return { en: renderToStaticMarkup(<English />), ru: renderToStaticMarkup(<Russian />) }
}

it('the masters page holds the approved texts in both languages', async () => {
  const { en, ru } = await renderMasters()
  for (const phrase of [
    'Bring your craft.', 'Write to the circle of masters', 'Before we talk about work',
    '<h3>Equals, not followers</h3>', '<h3>Knowledge is not sold in steps</h3>', '<h3>No promises we cannot keep</h3>',
    'What can you bring?', '<h3>A craft</h3>', 'You build and lead your own course.', '<h3>A retreat</h3>', '<h3>A place</h3>', '<h3>Code or translation</h3>',
    'You bring', 'The academy brings', 'Money, in plain sight',
    'Come to a circle as a guest. See who lands here.', 'A living person reads this and answers.',
  ]) expect(en).toContain(phrase)
  for (const phrase of [
    'Приноси своё ремесло.', 'Написать кругу мастеров', 'Прежде чем о деле',
    '<h3>Равные, а не последователи</h3>', '<h3>Знание не продаётся по ступеням</h3>', '<h3>Не обещаем лишнего</h3>',
    'Что можно принести', '<h3>Ремесло</h3>', 'Ты собираешь и ведёшь свой курс.', '<h3>Ретрит</h3>', '<h3>Место</h3>', '<h3>Код или перевод</h3>',
    'Ты приносишь', 'Академия даёт', 'О деньгах прямо', 'Сотворим вместе?',
    'Приди на круг гостем. Посмотри, кто сюда прилетает.', 'Читает и отвечает живой человек.',
  ]) expect(ru).toContain(phrase)
  expect(en).toMatch(/Shall we <span[^>]*>co-create<\/span>\?/)
  for (const html of [en, ru]) {
    expect(html).toContain('href="#start"')
    expect(html).toContain('id="start"')
    expect(html).toContain('id="ways"')
  }
  const languages = {
    en: 'https://synergify.com/masters/',
    ru: 'https://synergify.com/ru/masters/',
    'x-default': 'https://synergify.com/masters/',
  }
  for (const url of [languages.en, languages.ru]) {
    expect(sitemap()).toContainEqual({ url, alternates: { languages } })
  }
})

it('the form sends the lead topic to the care desk', async () => {
  const pages = await renderMasters()
  const { sendCare } = await import('../../lib/care-submit')
  for (const [locale, path, messageLabel, emailLabel] of [
    ['en', '/masters/', 'What would you like to bring?', 'Your email'],
    ['ru', '/ru/masters/', 'Что хочешь принести?', 'Твой email'],
  ] as const) {
    const pageUrl = 'https://synergify.com' + path
    const form = pages[locale].match(/<form\b.*?<\/form>/)?.[0] ?? ''
    expect(form).toMatch(/<input(?=[^>]*type="hidden")(?=[^>]*name="topic")[^>]*value="lead"/)
    expect(form).toMatch(/<input(?=[^>]*type="hidden")(?=[^>]*name="pageUrl")[^>]*>/)
    expect(form).toContain(`value="${pageUrl}"`)
    expect(form).toContain('name="company"')
    expect(form).toMatch(new RegExp(`<label[^>]*for="care-message"[^>]*>${messageLabel.replace('?', '\\?')}</label>`))
    expect(form).toMatch(new RegExp(`<label[^>]*for="care-email"[^>]*>${emailLabel}</label>`))
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { status: 200 }))
    expect(await sendCare(fetchImpl, locale, {
      topic: 'lead', message: ' A craft to share ', email: ' master@example.com ', pageUrl, company: '',
    })).toBe('ok')
    expect(fetchImpl).toHaveBeenCalledExactlyOnceWith('/api/care', {
      method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' },
      signal: expect.any(AbortSignal),
      body: JSON.stringify({
        site: 'academy', locale, topic: 'lead', message: 'A craft to share', email: 'master@example.com', pageUrl, company: '',
      }),
    })
  }
})

it('six deals are listed in both languages', async () => {
  const { en, ru } = await renderMasters()
  const deals = (html: string) => Array.from(
    (html.match(/<ul[^>]*class="masters-deals"[^>]*>(.*?)<\/ul>/)?.[1] ?? '').matchAll(/<li[^>]*>(.*?)<\/li>/g),
    ([, title]) => title,
  )
  expect(deals(en)).toEqual(['Full campus', 'Payment per guest', 'Buyout', 'Free place for the leader', 'Package with meals', 'Expedition'])
  expect(deals(ru)).toEqual(['Полный кампус', 'Оплата за гостя', 'Выкуп', 'Бесплатное место', 'Пакет с питанием', 'Экспедиция'])
})

it('keeps care and lead fields disabled until hydration in both languages', async () => {
  const masters = await renderMasters()
  for (const [lead, care, message] of [
    [masters.en, renderToStaticMarkup(<Care />), 'This form needs JavaScript.'],
    [masters.ru, renderToStaticMarkup(<RussianCare />), 'Для этой формы нужен JavaScript.'],
  ]) {
    for (const page of [lead, care]) {
      const form = page.match(/<form\b.*?<\/form>/)?.[0] ?? ''
      expect(form).toContain(`<noscript>${message}</noscript>`)
      expect(form).toMatch(/<form[^>]*method="post"/i)
      const group = form.match(/<fieldset[^>]* disabled[^>]*>(.*?)<\/fieldset>/)?.[1] ?? ''
      expect(group).toContain('name="message"')
      expect(group).toContain('name="email"')
      expect(group).toContain('type="submit"')
    }
  }
})
