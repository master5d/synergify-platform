import { readFileSync, readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { buildArtifact } from './lesson-views/extract'

const pack = 'packs/tochka-sborki'
const moduleSlug = '03-stack-selection'
const unit = 'u2-stack-matrix'
const read = (path: string) => readFileSync(path, 'utf8').replace(/\r\n/g, '\n')

describe.each(['ru', 'en'] as const)('stack practice (%s)', locale => {
  const ru = locale === 'ru'
  const dir = `${pack}/content/${locale}/${moduleSlug}`
  const lessons = readdirSync(dir).filter(f => f.endsWith('.mdx')).map(f => read(`${dir}/${f}`))
  const mdx = read(`${dir}/${unit}.mdx`)
  const practice = mdx.match(/<Phase type="practice">([\s\S]*?)<\/Phase>/)?.[1] ?? ''
  const heading = ru ? '## Одна задача — три модели' : '## One task, three models'
  const exercise = practice.split(heading)[1]?.split('\n## ')[0] ?? ''
  const [task, check = ''] = exercise.split(ru ? '**Самопроверка**' : '**Self-check**')
  const models = ru ? ['Американская облачная', 'Китайская', 'Локальная'] : ['US cloud', 'Chinese', 'Local']
  const fields = ru
    ? ['Качество ответа', 'Работа с инструментами', 'Цена', 'Время на проверку', 'Для каких задач и почему']
    : ['Answer quality', 'Tool use', 'Price', 'Verification time', 'Suitable tasks and why']
  const tools = ru ? ['калькулятор', 'калькулятор', 'без инструментов'] : ['calculator', 'calculator', 'no tools']
  const hasEvidence = (text: string) => models.every((model, i) =>
    text.split('\n').some(line => line.startsWith('- ' + model) && line.includes(tools[i])))
  const coversCheck = (text: string) => [...fields, ...models, '8 + 5 = 13'].every(term =>
    text.toLowerCase().includes(term.toLowerCase()))

  it('rejects a missing tool observation or incomplete self-check', () => {
    expect(hasEvidence(task)).toBe(true)
    expect(coversCheck(check)).toBe(true)
    for (const tool of tools) expect(hasEvidence(task.replaceAll(tool, ''))).toBe(false)
    for (const term of [...fields, ...models]) {
      expect(coversCheck(check.toLowerCase().replaceAll(term.toLowerCase(), ''))).toBe(false)
    }
  })

  it('has one comparison across the module, inside the matrix practice', () => {
    const count = (texts: string[]) => texts.join('\n').split(heading).length - 1
    const tables = (texts: string[]) => texts.join('\n').split('\n').filter(line =>
      line.startsWith('|') && fields.every(field => line.includes(field)))
    expect(count(lessons)).toBe(1)
    expect(tables(lessons)).toHaveLength(1)
    expect(tables([...lessons, practice.replace(heading, '')])).toHaveLength(2)
    expect(exercise).toBeTruthy()
    expect(count([...lessons, practice])).toBe(2)
  })

  it('uses one fixed fictional prompt and three matching sample outcomes offline', () => {
    expect(task).toContain(ru ? 'без изменений' : 'unchanged')
    expect(task).toContain(ru ? 'Ничего не отправляй' : 'Do not send')
    expect(task.match(/^> .+$/gm)).toEqual([expect.stringMatching(/A=8.*B=5.*A=8/)])
    const outcomes = task.split('\n').filter(line => line.startsWith('- '))
    expect(outcomes).toHaveLength(3)
    models.forEach((model, i) => {
      expect(outcomes[i]).toContain(model)
      expect(outcomes[i].match(/\d+/g)).toEqual([['13','3','1'], ['21','1','4'], ['13','2','3']][i])
    })
  })

  it('shows the arithmetic behind the two calculator answers before self-check', () => {
    expect(task).toContain('8 + 5 = 13')
    expect(task).toContain('8 + 5 + 8 = 21')
    expect(task).toContain(ru ? 'вымышленный' : 'fictional')
  })

  it('leaves a blank for each criterion and model', () => {
    const rows = task.split('\n').filter(line => line.startsWith('|'))
      .map(line => line.split('|').slice(1, -1).map(s => s.trim()))
    expect(rows[0]).toEqual([ru ? 'Модель' : 'Model', ...fields])
    expect(rows[1]).toEqual(Array(6).fill('---'))
    expect(rows.slice(2)).toEqual(models.map(model => [model, '…', '…', '…', '…', '…']))
  })

  it('checks the duplicate, tools, cost, review effort and a justified use for each model', () => {
    expect(check).toContain('8 + 5 = 13')
    for (const term of fields) expect(check.toLowerCase()).toContain(term.toLowerCase())
    for (const model of models) expect(check).toContain(model)
    const uses = ru
      ? ['срочных отчётов', 'черновиков', 'предварительных оценок']
      : ['urgent reports', 'drafts', 'rough estimates']
    models.forEach((model, i) => {
      const advice = check.split(model)[1]?.split(',')[0]
      expect(advice).toContain(uses[i])
    })
  })

  it('keeps the learner view aligned with the unit', () => {
    const view = JSON.parse(read(`${pack}/views/${locale}/${moduleSlug}/${unit}.json`))
    const { checks } = JSON.parse(read(`${dir}/_meta.json`))
    expect(view).toMatchObject(buildArtifact({ module: moduleSlug, locale, unit, mdx, checks, title: view.title }))
  })
})
