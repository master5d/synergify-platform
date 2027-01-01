import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

// Сборка академии не ходит в сеть за шрифтами: next/font/google качал их на каждом `next build`
// и дважды за 2026-09-28 уронил deploy-academy («Can't resolve …/font/google/font»).
// Шрифты лежат в app/fonts (OFL, происхождение — app/fonts/README.md).
const APP = join(__dirname, '..', 'app')
const layout = readFileSync(join(APP, 'layout.tsx'), 'utf8')

describe('шрифты академии — локальные', () => {
  it('layout не тянет next/font/google', () => {
    expect(layout).not.toMatch(/next\/font\/google/)
    expect(layout).toMatch(/next\/font\/local/)
  })

  const srcs = [...layout.matchAll(/src:\s*'(\.\/fonts\/[^']+)'/g)].map((m) => m[1])

  it('подключает локальные Forum 400 и Geologica 300–500 в WOFF2', () => {
    expect(srcs).toEqual(['./fonts/Forum-Regular.woff2', './fonts/Geologica-wght.woff2'])
    expect(layout).toMatch(/Forum-Regular\.woff2',\s*weight: '400',\s*variable: '--font-display'/)
    expect(layout).toMatch(/Geologica-wght\.woff2',\s*weight: '300 500',\s*variable: '--font-body'/)
    for (const src of srcs) expect(readFileSync(join(APP, src)).subarray(0, 4).toString()).toBe('wOF2')
  })

  it('у каждого шрифта рядом его лицензия OFL', () => {
    const forum = readFileSync(join(APP, 'fonts', 'OFL-forum.txt'), 'utf8')
    const geologica = readFileSync(join(APP, 'fonts', 'OFL-geologica.txt'), 'utf8')
    expect(forum).toMatch(/SIL Open Font License, Version 1\.1/)
    expect(geologica).toMatch(/SIL Open Font License, Version 1\.1/)
    expect(forum).toMatch(/with Reserved Font Name "Forum"/)
  })
})
