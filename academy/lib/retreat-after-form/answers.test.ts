import { describe, expect, it } from 'vitest'
import { parseCsv, toCsv } from '../retreat-core/csv'
import { readAnswers } from '../retreat-core/form-answers'
import { summarizeAfter } from './answers'
import { AFTER_QUESTIONS, DEFAULT_AFTER_ON, afterFormText, afterTemplateCsv } from './questions'

const headers = parseCsv(afterTemplateCsv(DEFAULT_AFTER_ON, 'en'))[0]
const summaryOf = (rows: string[][], header = headers) => summarizeAfter(readAnswers(toCsv([header, ...rows], 'en'), true))

describe('post-retreat questionnaire', () => {
  it.each(['ru', 'en'] as const)('uses the same selected questions in the form and CSV headers (%s)', (locale) => {
    const selected = ['recommend', 'remove'] as const
    const text = afterFormText(selected, locale)
    expect(text).toContain(AFTER_QUESTIONS[0].text[locale])
    expect(text).toContain(AFTER_QUESTIONS[2].text[locale])
    expect(text).toContain(AFTER_QUESTIONS[3].text[locale])
    expect(text).not.toContain(AFTER_QUESTIONS[1].text[locale])
    expect(text).not.toContain(AFTER_QUESTIONS[4].text[locale])
    expect(parseCsv(afterTemplateCsv(selected, locale))).toEqual([[0, 2, 3].map((i) => AFTER_QUESTIONS[i].short[locale])])
  })

  it.each(['ru', 'en'] as const)('makes both publication permissions separate and defaults both to no (%s)', (locale) => {
    const text = afterFormText(DEFAULT_AFTER_ON, locale)
    const defaultNo = locale === 'ru' ? 'по умолчанию — нет' : 'default: no'
    for (const q of AFTER_QUESTIONS.slice(4)) {
      expect(text).toContain(`${q.text[locale]} (`)
      expect(text.split('\n').find((line) => line.includes(q.text[locale]))).toContain(defaultNo)
    }
    expect(parseCsv(afterTemplateCsv(['publish', 'publishName'], locale))).toEqual([[AFTER_QUESTIONS[0].short[locale]]])
    const questionsAsHeaders = text.split('\n').filter((line) => /^\d+\./.test(line))
    expect(summaryOf([['Guest', 'Rest', '', 'yes', 'yes', 'yes']], questionsAsHeaders).publishable)
      .toEqual([{ row: 2, text: 'Rest', name: 'Guest' }])
  })
})

describe('post-retreat response summary', () => {
  it('allows only explicit yes for the review and requires another explicit yes for its name', () => {
    const result = summaryOf([
      ['Ada Example', 'A new practice', 'Long waits', 'YES', ' ДА ', ' yes '],
      ['Bela Example', 'Rest', '', 'нет', 'yes', 'да, если спросите'],
      ['Cleo Example', 'Perspective', '', 'maybe', '', 'yes'],
      ['Dara Example', 'Silence', '', '', 'true', 'yes'],
      ['Eli Example', 'Clarity', '', 'да', 'нет', 'да'],
      ['Faye Example', 'Space', '', '1', 'yes'],
      ['Gail Example', 'Time', '', '', 'yes!', 'yes'],
    ])
    expect(result.publishable).toEqual([
      { row: 2, text: 'A new practice', name: 'Ada Example' },
      { row: 3, text: 'Rest' },
      { row: 7, text: 'Space' },
    ])
    expect(result.privateReviews.map((r) => r.row)).toEqual([4, 5, 6, 8])
    expect(result.answers.map((r) => r.publish)).toEqual(['yes', 'yes', 'missing', 'unknown', 'no', 'yes', 'unknown'])
    expect(result.answers[1].publishName).toBe('unknown')
    expect(result.answers[5].publishName).toBe('missing')
    expect(result.answers[0].remove).toBe('Long waits')
    expect(result.recommended).toBe(2)
  })

  it('applies the final response to the review, name and recommendation before grouping', () => {
    const result = summaryOf([
      ['Алёна  Пример', 'Original', '', 'yes', 'yes', 'yes'],
      ['Other Guest', 'Original with name', '', 'no', 'yes', 'yes'],
      [' алена пример ', 'Revised', 'Late sessions', 'no', '', 'yes'],
      ['other guest', 'Updated anonymously', '', 'yes', 'yes', 'no'],
    ])
    expect(result.replacedRows).toEqual([2, 3])
    expect(result.answers.map((a) => a.row)).toEqual([4, 5])
    expect(result.recommended).toBe(1)
    expect(result.privateReviews).toEqual([{ row: 4, text: 'Revised' }])
    expect(result.publishable).toEqual([{ row: 5, text: 'Updated anonymously' }])
  })

  it('fails closed for missing or ambiguous publication columns', () => {
    const result = summaryOf(
      [['Guest', 'Rest', 'yes', 'no', 'yes']],
      [headers[0], headers[1], headers[4], AFTER_QUESTIONS[4].short.ru, headers[5]],
    )
    expect(result.missingColumns).toContain('publish')
    expect(result.answers[0].publish).toBe('missing')
    expect(result.publishable).toEqual([])
    expect(result.privateReviews).toEqual([{ row: 2, text: 'Rest' }])
    expect(summaryOf([['', 'No identity', '', 'yes', 'yes', 'yes']]).publishable).toEqual([])
    expect(summaryOf([['Guest', '']], [headers[0], headers[1]]).publishable).toEqual([])
  })

  it('accepts quoted multiline text and rejects malformed quoted permission cells', () => {
    const csv = 'Guest,"Retreat takeaway (note; keep; this)",Publish review\r\nGuest,"One\nTwo",yes'
    expect(summarizeAfter(readAnswers(csv, true)).publishable).toEqual([{ row: 2, text: 'One\nTwo' }])
    expect(() => readAnswers('Guest,Retreat takeaway,Publish review\nGuest,Rest,"yes', true)).toThrow('Unclosed CSV quote')
    expect(() => readAnswers('Guest,Retreat takeaway,Publish review\nGuest,Rest,"y"es', true)).toThrow('Invalid CSV quoting')
  })
})
