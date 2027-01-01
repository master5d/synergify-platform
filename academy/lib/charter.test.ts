import { expect, it } from 'vitest'
import { getCharter } from './charter'

it('the charter keeps twelve rules in both languages', () => {
  expect(getCharter('en').rules).toHaveLength(12)
  expect(getCharter('ru').rules).toHaveLength(12)
})

it('a circle and a course are unpaid, a retreat is a separate agreement', () => {
  const en = getCharter('en').rules
  const ru = getCharter('ru').rules

  expect(en[0].body).toContain('The topic of a circle is announced in advance, whichever master opens it.')
  expect(ru[0].body).toContain('Тему круга объявляют заранее, кто бы из мастеров его ни открывал.')
  expect(en[1].body).toContain('Masters take turns, and nobody is paid for a circle or a course.')
  expect(ru[1].body).toContain('Мастера ведут по очереди, и никто не получает плату за круг или курс.')
  expect(en[1].body).toContain('A retreat is a separate agreement between its leader and the venue, outside the academy.')
  expect(ru[1].body).toContain('Ретрит — отдельная договорённость ведущего с площадкой за пределами академии.')
})
