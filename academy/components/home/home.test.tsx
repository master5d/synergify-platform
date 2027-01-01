import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import Home from '../../app/page'
import RussianHome from '../../app/ru/page'
import Tools from '../../app/tools/page'
import RussianTools from '../../app/ru/tools/page'
import { getDictionary } from '../../lib/dictionaries'
import { TOOL_ROUTES } from '../../lib/paths'

const en = renderToStaticMarkup(<Home />)
const ru = renderToStaticMarkup(<RussianHome />)

it('the home holds the approved texts in both languages', () => {
  for (const phrase of [
    'You have landed.',
    'We meet starseeds on arrival. Here you get your bearings, find your pack and begin the work you came to do.',
    'Join the next circle',
    'Arrive.',
    'Get your bearings.',
    'Find your pack.',
    'Train your abilities.',
    'Take up your mission.',
    'The next circle',
    'One hour on video, every second week, in English. A master opens the circle, each person speaks once, and then we talk. Listening with your camera off is fine.',
    'The date comes by letter.',
    'We write about the circle and nothing else.',
    'Eight steps of attention practice, honest about benefit and risk.',
    'For those who lead retreats and those who host them.',
    'For those who work with people and want to gather a first small group.',
    'Memory, attention and speed reading. Open without signing in.',
    'More tools',
    'Masters of the academy',
    'No one stands above the circle. Each master holds one craft and passes it on.',
    'Bring your craft',
    'House rules',
    'The courses are free. Nothing is held back for a higher price.',
  ]) expect(en.includes(phrase), phrase).toBe(true)
  for (const phrase of [
    'С прибытием на Землю.',
    'Мы встречаем звёздных странников. Здесь можно осмотреться, найти свою стаю и взяться за дело, ради которого ты здесь.',
    'Прийти на круг',
    'Прибыть.',
    'Осмотреться.',
    'Найти стаю.',
    'Тренировать способности.',
    'Взяться за миссию.',
    'Ближайший круг',
    'Час по видео, раз в две недели, на английском. Мастер открывает круг, каждый говорит по разу, потом общий разговор. Можно просто слушать с выключенной камерой.',
    'Дата придёт письмом.',
    'Пишем только о круге.',
    'восемь шагов практики внимания, честно про пользу и риск.',
    'для тех, кто ведёт ретриты, и тех, кто их принимает.',
    'для тех, кто работает с людьми и хочет собрать первую малую группу.',
    'память, внимание, скорочтение. Без входа.',
    'Другие инструменты',
    'Мастера академии',
    'Над кругом никто не стоит. Каждый мастер держит своё ремесло и передаёт его дальше.',
    'Принести своё ремесло',
    'Правила дома',
    'Курсы бесплатны. За доплату ничего не прячем.',
  ]) expect(ru.includes(phrase), phrase).toBe(true)
  expect(en).not.toContain('t.me/')
  expect(ru).toContain('https://t.me/kundaliniRUs')
  expect(en).not.toContain('a time of transition')
  expect(ru).not.toContain('время перехода')
  for (const [html, prefix, suffix] of [[en, '/', 'en/'], [ru, '/ru/', '']]) {
    for (const id of ['path', 'masters', 'rules', 'circle']) {
      expect(html).toContain(`href="#${id}"`)
      expect(html).toContain(`id="${id}"`)
    }
    for (const page of ['tools', 'trainers', 'masters', 'rules', 'care']) {
      expect(html).toContain(`href="${prefix}${page}/"`)
    }
    for (const course of ['silence', 'retreat', 'one-to-one']) {
      expect(html).toContain(`href="https://synergify.com/${course}/${suffix}"`)
    }
    expect(html).not.toContain('ai.synergify.com')
  }
})

it('there is no founder block and no portrait', () => {
  for (const locale of ['en', 'ru'] as const) {
    expect(Object.keys(getDictionary(locale).academy).join(' ')).not.toMatch(/founder|manifest|faq/i)
  }
  expect(en + ru).not.toMatch(/<img\b|author\.jpg|founder|основатель|dragon|#manifest|#faq/i)
})

it('an empty seat is shown as open', () => {
  expect(en.match(/Seat open/g)).toHaveLength(3)
  expect(ru.match(/Место свободно/g)).toHaveLength(3)
  expect(en).toMatch(/Alexander.*Astrology.*Shamanic traditions.*Energy and healing/)
  expect(ru).toMatch(/Александр.*астрология.*шаманские традиции.*энергия и исцеление/)
})

it('the circle form has a label, a trap field and a no-script action', () => {
  for (const [html, locale] of [[en, 'en'], [ru, 'ru']]) {
    const form = html.match(/<form\b.*?<\/form>/)?.[0] ?? ''
    expect(form).toMatch(/<form[^>]*action="\/api\/circle"/)
    expect(form).toMatch(/<form[^>]*method="post"/i)
    expect(form).toContain('<label for="circle-email"')
    expect(form).toMatch(/<input(?=[^>]*id="circle-email")(?=[^>]*type="email")[^>]*name="email"/)
    expect(form).toMatch(/<input(?=[^>]*hidden)[^>]*name="website"/)
    expect(form).toMatch(new RegExp(`<input(?=[^>]*value="${locale}")[^>]*name="lang"`))
    expect(form).toContain('aria-live="polite"')
  }
})

it('both tool shelves link every tool, trainers and the separate course', () => {
  for (const [html, locale, prefix] of [
    [renderToStaticMarkup(<Tools />), 'en', '/'],
    [renderToStaticMarkup(<RussianTools />), 'ru', '/ru/'],
  ] as const) {
    for (const [slug, label] of Object.entries(TOOL_ROUTES)) {
      expect(html).toContain(`href="${prefix}tools/${slug}/"`)
      expect(html).toContain(label[locale])
    }
    expect(html).toContain(`href="${prefix}trainers/"`)
    expect(html).toContain(locale === 'en' ? 'https://ai.synergify.com/en/' : 'https://ai.synergify.com')
    expect(html).toContain(locale === 'en' ? 'a course on vibe coding' : 'курс по vibe-кодингу')
  }
})
