import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, unlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const root = fileURLToPath(new URL('../../', import.meta.url))
const guard = join(root, 'scripts', 'check-retired-addresses.mjs')

function runGuard(cwd: string) {
  return spawnSync(process.execPath, [guard], { cwd, encoding: 'utf8', timeout: 30_000 })
}

function withTree(check: (tree: string) => void) {
  const tree = mkdtempSync(join(tmpdir(), 'retired-addresses-'))
  try {
    writeFileSync(join(tree, 'lesson.mdx'), 'An ordinary unlinked praktika.\n')
    for (const args of [['init', '--quiet'], ['add', '--', 'lesson.mdx']]) {
      const git = spawnSync('git', args, { cwd: tree, encoding: 'utf8', timeout: 10_000 })
      expect(git.status, git.stderr).toBe(0)
    }
    check(tree)
  } finally {
    rmSync(tree, { recursive: true, force: true })
  }
}

describe('retired addresses', () => {
  it('no product file names a retired address', () => {
    const result = runGuard(root)
    expect(result.status, result.stderr).toBe(0)
  })

  it('a planted old address is reported with file and line', () => {
    withTree(tree => {
      writeFileSync(join(tree, 'lesson.mdx'), [
        'An ordinary unlinked praktika.',
        '[Absolute](https://academy.synergify.com/lesson/)',
        '[Relative](/ru/trenazhery/?view=all)',
        '[Bare](pravila)',
        '[Encoded](/login/?return_to=%2Fodin-na-odin%2F)',
        '[Current](/retreat/)',
        '[rules]: pravila',
        '[tools]: <instrumenty> "Tools"',
        '[current-rules]: rules',
        '',
      ].join('\n'))
      const result = runGuard(tree)
      expect(result.status, result.stderr).toBe(1)
      expect(result.stderr).toContain('lesson.mdx:2')
      expect(result.stderr).toContain('lesson.mdx:3')
      expect(result.stderr).toContain('lesson.mdx:4')
      expect(result.stderr).toContain('lesson.mdx:5')
      expect(result.stderr).toContain('lesson.mdx:7')
      expect(result.stderr).toContain('lesson.mdx:8')
      expect(result.stderr).not.toContain('lesson.mdx:1')
      expect(result.stderr).not.toContain('lesson.mdx:6')
      expect(result.stderr).not.toContain('lesson.mdx:9')
    })
  })

  it('an unreadable root is exit 2, not clean', () => {
    const tree = mkdtempSync(join(tmpdir(), 'retired-addresses-no-git-'))
    try {
      const result = runGuard(tree)
      expect(result.status, result.stderr).toBe(2)
      expect(result.stderr).toContain('Cannot check retired addresses')
    } finally {
      rmSync(tree, { recursive: true, force: true })
    }

    withTree(tree => {
      unlinkSync(join(tree, 'lesson.mdx'))
      const result = runGuard(tree)
      expect(result.status, result.stderr).toBe(2)
      expect(result.stderr).toContain('lesson.mdx')
    })
  })
})
