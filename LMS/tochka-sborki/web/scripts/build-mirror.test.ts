import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, it } from 'vitest'

it('passes the unconverted mirror path through the npm build lifecycle', () => {
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
  expect(pkg.scripts['build:mirror']).toBe('node scripts/build-mirror.mjs')
  const dir = mkdtempSync(join(tmpdir(), 'lms-mirror-'))
  try {
    const npm = join(dir, 'npm-cli.cjs')
    writeFileSync(npm, [
      'const { writeSync } = require("node:fs")',
      'writeSync(1, JSON.stringify([process.argv.slice(2), process.env.COURSE_MIRROR, process.env.COURSE_BASE_PATH]))',
      'process.exit(7)',
    ].join('\n'))
    const script = fileURLToPath(new URL('./build-mirror.mjs', import.meta.url))
    // Windows treats env keys case-insensitively and npx can supply its own npm_execpath.
    const env = { ...process.env }
    for (const key of Object.keys(env)) {
      if (key.toLowerCase() === 'npm_execpath') delete env[key]
    }
    const run = spawnSync(process.execPath, [script], {
      cwd: dir,
      env: { ...env, npm_execpath: npm, COURSE_MIRROR: '0', COURSE_BASE_PATH: 'C:/Program Files/Git/ts-gitbook' },
      encoding: 'utf8',
    })
    expect(run.status, run.stderr + run.stdout).toBe(7)
    expect(JSON.parse(run.stdout)).toEqual([['run', 'build'], '1', '/ts-gitbook'])
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
