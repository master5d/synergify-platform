import { expect, it } from 'vitest'
import pkg from '../package.json'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { join } from 'node:path'
import { tmpdir } from 'node:os'

it('rejects HTML, RSC and chunk leaks, even on a mirror with AUTHOR_PREVIEW set', () => {
  expect(pkg.scripts.postbuild).toContain('node scripts/check-lesson-source.mjs out')
  const dir = mkdtempSync(join(tmpdir(), 'lesson-export-'))
  const check = (preview = '', mirror = '') => spawnSync(process.execPath, ['scripts/check-lesson-source.mjs', dir], {
    env: { ...process.env, AUTHOR_PREVIEW: preview, COURSE_MIRROR: mirror },
    encoding: 'utf8',
  })
  try {
    writeFileSync(join(dir, 'index.html'), '<div id="phase-1"></div>')
    expect(check().status).toBe(0)
    for (const [name, leak] of [
      ['chunk.js', 'const attr="data-src"'],
      ['page.txt', 'vscode://file/course/lesson.mdx:1'],
      ['bundle.js', '"/build/packs/demo/content/en/mod/unit.mdx"'],
      ['index.html', '<p data-src="unit.mdx:2">'],
    ]) {
      writeFileSync(join(dir, name), leak)
      const result = check()
      expect(result.status).toBe(1)
      expect(result.stderr).toContain(name)
      writeFileSync(join(dir, name), '')
    }
    writeFileSync(join(dir, 'index.html'), '<div data-src="unit.mdx:1">')
    expect(check('1').status).toBe(0)
    expect(check('1', '1').status).toBe(1)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
