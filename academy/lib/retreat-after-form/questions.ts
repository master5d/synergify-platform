import type { Lang } from '../retreat-calc/engine'
import { toCsv } from '../retreat-core/csv'
import { QUESTIONS } from '../retreat-guest-form/questions'

const guestName = QUESTIONS.find((question) => question.id === 'name')!

export const AFTER_QUESTIONS = [
  { id: 'name', text: guestName.text, short: guestName.short },
  {
    id: 'review',
    text: { ru: 'Что вам дал ретрит?', en: 'What did you get out of the retreat?' },
    short: { ru: 'Что дал ретрит', en: 'Retreat takeaway' },
  },
  {
    id: 'remove',
    text: { ru: 'Что бы вы убрали из программы?', en: 'What would you remove from the program?' },
    short: { ru: 'Что убрать', en: 'What to remove' },
  },
  {
    id: 'recommend',
    text: { ru: 'Посоветовали бы вы этот ретрит?', en: 'Would you recommend this retreat?' },
    short: { ru: 'Посоветовали бы', en: 'Would recommend' },
  },
  {
    id: 'publish',
    text: { ru: 'Можно ли опубликовать ваш ответ на вопрос «Что вам дал ретрит?»?', en: 'May we publish your answer to “What did you get out of the retreat?”?' },
    short: { ru: 'Публикация отзыва', en: 'Publish review' },
  },
  {
    id: 'publishName',
    text: { ru: 'Если вы разрешили публикацию отзыва, можно ли указать ваше имя рядом с ним?', en: 'If you agreed to publication, may we include your name with the review?' },
    short: { ru: 'Публикация имени', en: 'Publish name' },
  },
] as const

export type AfterQuestionId = typeof AFTER_QUESTIONS[number]['id']
export const YES_NO = { ru: { yes: 'да', no: 'нет' }, en: { yes: 'yes', no: 'no' } }
export const DEFAULT_AFTER_ON = AFTER_QUESTIONS.map((q) => q.id)

const COPY = {
  ru: {
    title: 'Анкета после ретрита',
    intro: 'Поделитесь, пожалуйста, впечатлениями. Имя нужно, чтобы команда могла учесть ваш последний ответ.',
    private: 'Ваши ответы останутся у команды ретрита.',
    consent: 'Команда может опубликовать ответ о том, что вам дал ретрит, только с вашего согласия. По умолчанию — «нет».',
    name: 'Имя рядом с отзывом укажем только с отдельного согласия. По умолчанию — «нет».',
    required: '(обязательно)',
    choice: '(да / нет)',
    permission: '(да / нет, по умолчанию — нет)',
  },
  en: {
    title: 'Post-retreat form',
    intro: 'Please share your feedback. We ask for your name so the team can use your latest response.',
    private: 'Your answers will stay with the retreat team.',
    consent: 'The team may publish your answer about what you got out of the retreat only with your permission. The default is “no”.',
    name: 'We will include your name with the review only with separate permission. The default is “no”.',
    required: '(required)',
    choice: '(yes / no)',
    permission: '(yes / no, default: no)',
  },
}

export function afterQuestions(on: readonly AfterQuestionId[]) {
  return AFTER_QUESTIONS.filter(({ id }) => {
    if (id === 'name') return true
    if (id === 'publish' && !on.includes('review')) return false
    if (id === 'publishName' && (!on.includes('review') || !on.includes('publish'))) return false
    return on.includes(id)
  })
}

export function afterFormText(on: readonly AfterQuestionId[], lang: Lang): string {
  const c = COPY[lang]
  const questions = afterQuestions(on)
  const publish = questions.some((q) => q.id === 'publish')
  const withName = questions.some((q) => q.id === 'publishName')
  const intro = [c.intro, publish ? c.consent : c.private, ...(withName ? [c.name] : [])].join(' ')
  const lines = questions.map(({ id, text }, index) => {
    const option = id === 'name' ? c.required : id === 'recommend' ? c.choice
      : id === 'publish' || id === 'publishName' ? c.permission : ''
    return `${index + 1}. ${text[lang]}${option ? ` ${option}` : ''}`
  })
  return [c.title, '', intro, '', ...lines, ''].join('\n')
}

export function afterTemplateCsv(on: readonly AfterQuestionId[], lang: Lang): string {
  return toCsv([afterQuestions(on).map((q) => q.short[lang])], lang)
}
