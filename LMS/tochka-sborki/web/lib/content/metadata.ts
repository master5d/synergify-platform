type Rule = (value: unknown, path: string, errors: string[]) => void

function check(expected: string, valid: (value: unknown) => boolean): Rule {
  return (value, path, errors) => {
    if (!valid(value)) errors.push(`${path}: expected ${expected}`)
  }
}

const text = check('a non-empty string', value => typeof value === 'string' && value.trim().length > 0)
const boolean = check('a boolean', value => typeof value === 'boolean')

function integer(minimum: number): Rule {
  return check(`an integer >= ${minimum}`, value =>
    typeof value === 'number' && Number.isInteger(value) && value >= minimum)
}

function optional(rule: Rule): Rule {
  return (value, path, errors) => {
    if (value !== undefined) rule(value, path, errors)
  }
}

function object(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    && [Object.prototype, null].includes(Object.getPrototypeOf(value))
}

function fields(shape: Record<string, Rule>): Rule {
  return (value, path, errors) => {
    if (!object(value)) {
      errors.push(`${path || 'root'}: expected an object`)
      return
    }
    for (const [key, rule] of Object.entries(shape)) {
      rule(value[key], path ? `${path}.${key}` : key, errors)
    }
  }
}

function array(item: Rule): Rule {
  return (value, path, errors) => {
    if (!Array.isArray(value)) {
      errors.push(`${path}: expected an array`)
      return
    }
    value.forEach((entry, i) => item(entry, `${path}[${i}]`, errors))
  }
}

const unit = fields({ slug: text, title: text })
const objective = fields({ id: text, text })
const selfCheckFields = fields({
  id: text, unit: text, objective: text, question: text,
  options: array(text), answer: integer(0), explain: text,
})
const selfCheck: Rule = (value, path, errors) => {
  selfCheckFields(value, path, errors)
  if (object(value) && Array.isArray(value.options) && typeof value.answer === 'number'
      && Number.isInteger(value.answer) && value.answer >= value.options.length) {
    errors.push(`${path}.answer: index is outside options`)
  }
}
const pretest: Rule = (value, path, errors) => {
  if (!object(value)) {
    errors.push(`${path}: expected an object`)
    return
  }
  for (const [slug, ids] of Object.entries(value)) {
    const entry = `${path}.${slug}`
    array(text)(ids, entry, errors)
    if (Array.isArray(ids) && ids.length > 2) errors.push(`${entry}: expected at most two IDs`)
  }
}
const revision = fields({
  version: integer(2),
  date: check('a date in YYYY-MM-DD format', value => {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
    const date = new Date(value)
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
  }),
  summary: text,
})

const moduleMeta = fields({
  slug: optional(text), module: integer(0), title: text, description: text,
  duration: text, level: integer(0), units: array(unit),
  advanced: optional(boolean),
  layout: optional(check('"phases" or "prose"', value => value === 'phases' || value === 'prose')),
  objectives: optional(array(objective)), checks: optional(array(selfCheck)),
  pretest: optional(pretest), revision: optional(revision),
})
const unitFrontmatter = fields({
  slug: optional(text), title: text, unit: integer(1), module: integer(0), duration: text,
})

export function validateModuleMeta(value: unknown): string[] {
  const errors: string[] = []
  moduleMeta(value, '', errors)
  return errors
}

export function validateUnitFrontmatter(value: unknown): string[] {
  const errors: string[] = []
  unitFrontmatter(value, '', errors)
  return errors
}
