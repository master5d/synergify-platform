import { lastAnswerByName, matchQuestionColumns, type AnswersTable } from '../retreat-core/form-answers'
import { AFTER_QUESTIONS, type AfterQuestionId } from './questions'

export type YesNo = 'yes' | 'no' | 'missing' | 'unknown'

export function readYesNo(value: string): YesNo {
  switch (value.trim().toLowerCase()) {
    case 'yes': case 'да': return 'yes'
    case 'no': case 'нет': return 'no'
    case '': return 'missing'
    default: return 'unknown'
  }
}

interface AfterAnswer {
  row: number
  name: string
  review: string
  remove: string
  recommend: YesNo
  publish: YesNo
  publishName: YesNo
}

interface Review { row: number; text: string; name?: string }

export function summarizeAfter(table: AnswersTable) {
  // Повторяющиеся заголовки неоднозначны. В частности, нельзя брать «да» из первой колонки согласия.
  const columns = matchQuestionColumns(table.header, AFTER_QUESTIONS, true)
  const missingColumns = AFTER_QUESTIONS.filter(({ id }) => columns[id] === undefined).map(({ id }) => id)
  const rows = table.rows.map((cells, index): AfterAnswer => {
    const get = (id: AfterQuestionId) => (cells[columns[id] ?? -1] ?? '').trim()
    return {
      row: table.lines[index], name: get('name'), review: get('review'), remove: get('remove'),
      recommend: readYesNo(get('recommend')), publish: readYesNo(get('publish')), publishName: readYesNo(get('publishName')),
    }
  })
  const replacedRows: number[] = []
  const answers = lastAnswerByName(rows, (row) => row.name, (old) => replacedRows.push(old.row))
  const publishable: Review[] = []
  const privateReviews: Review[] = []
  for (const answer of answers) {
    if (!answer.review) continue
    const review = { row: answer.row, text: answer.review }
    if (answer.publish === 'yes' && answer.name) {
      publishable.push(answer.publishName === 'yes' ? { ...review, name: answer.name } : review)
    } else {
      privateReviews.push(review)
    }
  }
  return {
    answers, replacedRows, missingColumns, publishable, privateReviews,
    recommended: answers.filter((a) => a.recommend === 'yes').length,
  }
}
