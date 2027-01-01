import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { expect, it } from 'vitest'

const root = resolve(__dirname, '../../../..')
const web = 'LMS/tochka-sborki/web'
const academyPacks = ['living-practice', 'retreat', 'one-to-one']
const readSource = (file: string) => readFileSync(resolve(root, file), 'utf8')

it('no academy course asks for sign-in or admission', () => {
  for (const slug of academyPacks) {
    const config = readSource(`${web}/packs/${slug}/course.config.ts`)
    const gates = config.match(/\bgates:\s*\{([^}]*)\}/)?.[1]
    expect(gates, slug).toMatch(/\bauth:\s*false\b/)
    expect(gates, slug).toMatch(/\badmission:\s*false\b/)
  }
})

it('no academy copy calls the academy closed or names Tochka Sborki as its door', () => {
  const copyFiles = [
    'academy/app/layout.tsx',
    'academy/lib/care.ts',
    'academy/lib/charter.ts',
    'academy/lib/dictionaries.ts',
    'academy/lib/retreat-booklet/landing.ts',
    'LMS/care.json',
    `${web}/components/pages/certificate-page.tsx`,
    ...academyPacks.flatMap(slug =>
      ['course.config.ts', 'dictionaries.ts', 'course/certificate.ts', 'course/ecosystem.ts', 'course/intake-gate.ts']
        .map(file => `${web}/packs/${slug}/${file}`),
    ),
    'workers/email-templates/ts-finish-2-en.html',
    'workers/email-templates/ts-finish-2-ru.html',
  ]
  const retiredCopy = [
    /S\.A\.S\.H\.A|Synergema School|школ[ауыей]+ синергемы/iu,
    /(?:closed|gated) (?:school|academy)|закрыт[а-я]+ (?:школ[а-я]+|академи[а-я]+)/iu,
    /closed doors|the door in|дверь входа/iu,
    /(?:complet\w+|first finish) Tochka Sborki|Tochka Sborki was the entrance/iu,
    /(?:пройдя|прохождения) «Точк[ауи] Сборки»|«Точка Сборки» была входом/iu,
  ]
  const findings = copyFiles.flatMap(file => {
    const content = readSource(file)
    return retiredCopy.flatMap(pattern => {
      const match = content.match(pattern)
      return match ? [`${file}: ${match[0]}`] : []
    })
  })
  expect(findings).toEqual([])
})
