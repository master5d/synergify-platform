import { renderToStaticMarkup } from 'react-dom/server'
import { readFileSync } from 'node:fs'
import { expect, it, vi } from 'vitest'
import Home from '../../app/page'
import RussianHome from '../../app/ru/page'
import Masters from '../../app/masters/page'
import RussianMasters from '../../app/ru/masters/page'
import Tools from '../../app/tools/page'
import RussianTools from '../../app/ru/tools/page'
import { getDictionary } from '../../lib/dictionaries'
import { TOOL_ROUTES } from '../../lib/paths'

vi.mock('../../../LMS/masters.json', () => ({
  default: [
    {
      name: { en: 'Alexander', ru: 'Александр' },
      craft: { en: 'Attention practice, one-to-one work, tools', ru: 'Практика внимания, работа один на один, инструменты' },
    },
    { name: null, craft: { en: 'Astrology', ru: 'Астрология' } },
    { name: null, craft: { en: 'Shamanic traditions', ru: 'Шаманские традиции' } },
    { name: null, craft: { en: 'Energy and healing', ru: 'Энергия и исцеление' } },
  ],
}))

it('publishes changes to the circle and roster', () => {
  const workflow = readFileSync('../.github/workflows/deploy.yml', 'utf8')
  const paths = workflow.split('    paths:')[1].split(/\n\S/)[0]
  expect(paths).toContain("'LMS/circle.json'")
  expect(paths).toContain("'LMS/masters.json'")
})

const en = renderToStaticMarkup(<Home />)
const ru = renderToStaticMarkup(<RussianHome />)

it('headings and names carry no separator punctuation', () => {
  for (const [home, masters, copy] of [
    [en, renderToStaticMarkup(<Masters />), {
      homeTitle: 'You have landed.', mastersTitle: 'Bring your craft.',
      path: ['Arrive', 'Take up your mission'],
      cards: ['The Silence Where You Can Hear', 'Trainers'],
      roster: ['Alexander', 'Seat open'], craft: 'Attention practice, one-to-one work, tools',
      address: ['Earth', 'third planet of the Sun', 'Orion Arm', 'Milky Way', 'Local Group of galaxies'],
      rule: ['The courses are free.', 'Nothing is held back for a higher price.'],
      principles: ['Equals, not followers', 'A craft'],
    }],
    [ru, renderToStaticMarkup(<RussianMasters />), {
      homeTitle: 'С прибытием на Землю.', mastersTitle: 'Приноси своё ремесло.',
      path: ['Прибыть', 'Взяться за миссию'],
      cards: ['Тишина, в которой слышно', 'Тренажёры'],
      roster: ['Александр', 'Место свободно'], craft: 'Практика внимания, работа один на один, инструменты',
      address: ['Земля', 'третья планета от Солнца', 'рукав Ориона', 'Млечный Путь', 'Местная группа галактик'],
      rule: ['Курсы бесплатны.', 'За доплату ничего не прячем.'],
      principles: ['Равные, а не последователи', 'Ремесло'],
    }],
  ] as const) {
    expect(home).toContain(`<h1>${copy.homeTitle}</h1>`)
    expect(masters).toContain(`<h1>${copy.mastersTitle}</h1>`)
    for (const title of copy.path) expect(home).toContain(`<h2>${title}</h2>`)
    for (const title of copy.cards) expect(home).toContain(`<span>${title}</span>`)
    for (const name of copy.roster) expect(home).toContain(`<strong>${name}</strong>`)
    expect(home).toContain(`>${copy.craft}</`)
    for (const line of copy.address) expect(home).toContain(`<li>${line}</li>`)
    expect(home).toContain(`<li><p class="home-rule-first">${copy.rule[0]}</p><p>${copy.rule[1]}</p></li>`)
    for (const title of copy.principles) expect(masters).toContain(`<h3>${title}</h3>`)
  }
})

it('the home holds the approved texts in both languages', () => {
  for (const phrase of [
    'You have landed.',
    'We meet starseeds on arrival. Here you get your bearings, find your pack and begin the work you came to do.',
    'Join the next circle',
    '<h2>Arrive</h2>',
    '<h2>Get your bearings</h2>',
    '<h2>Find your pack</h2>',
    '<h2>Train your abilities</h2>',
    '<h2>Take up your mission</h2>',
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
    'The courses are free.</p><p>Nothing is held back for a higher price.</p>',
  ]) expect(en.includes(phrase), phrase).toBe(true)
  for (const phrase of [
    'С прибытием на Землю.',
    'Мы встречаем звёздных странников. Здесь можно осмотреться, найти свою стаю и взяться за дело, ради которого ты здесь.',
    'Прийти на круг',
    '<h2>Прибыть</h2>',
    '<h2>Осмотреться</h2>',
    '<h2>Найти стаю</h2>',
    '<h2>Тренировать способности</h2>',
    '<h2>Взяться за миссию</h2>',
    'Ближайший круг',
    'Час по видео, раз в две недели, на английском. Мастер открывает круг, каждый говорит по разу, потом общий разговор. Можно просто слушать с выключенной камерой.',
    'Дата придёт письмом.',
    'Пишем только о круге.',
    'Восемь шагов практики внимания, честно про пользу и риск.',
    'Для тех, кто ведёт ретриты, и тех, кто их принимает.',
    'Для тех, кто работает с людьми и хочет собрать первую малую группу.',
    'Память, внимание, скорочтение. Без входа.',
    'Другие инструменты',
    'Мастера академии',
    'Над кругом никто не стоит. Каждый мастер держит своё ремесло и передаёт его дальше.',
    'Принести своё ремесло',
    'Правила дома',
    'Курсы бесплатны.</p><p>За доплату ничего не прячем.</p>',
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
  expect(ru).toMatch(/Александр.*Астрология.*Шаманские традиции.*Энергия и исцеление/)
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

it('both tool shelves group every tool, trainers and the separate course', () => {
  for (const [html, locale, prefix] of [
    [renderToStaticMarkup(<Tools />), 'en', '/'],
    [renderToStaticMarkup(<RussianTools />), 'ru', '/ru/'],
  ] as const) {
    const groups = [...html.matchAll(/<h2>([^<]+)<\/h2>(<ul.*?<\/ul>)/g)]
    expect(groups.map(([, title]) => title)).toEqual(locale === 'en'
      ? ['For retreats', 'For practice', 'Learning with AI']
      : ['Для ретритов', 'Для практики', 'Учиться с ИИ'])
    const [[, , retreats], [, , practice], [, , learning]] = groups
    for (const [slug, label] of Object.entries(TOOL_ROUTES)) {
      const group = slug === 'format-ladder' ? practice : retreats
      expect(group).toContain(`href="${prefix}tools/${slug}/">${label[locale]}</a>`)
    }
    expect(practice).toContain(`href="${prefix}trainers/"`)
    expect(practice).toContain(`href="${prefix}trainers/eidetics/"`)
    expect(learning).toContain(locale === 'en' ? 'href="https://ai.synergify.com/en/"' : 'href="https://ai.synergify.com"')
    expect(learning).toContain(locale === 'en' ? 'a course on vibe coding' : 'курс по vibe-кодингу')
  }
})
