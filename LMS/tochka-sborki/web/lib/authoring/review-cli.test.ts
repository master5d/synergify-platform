import { readFileSync } from 'node:fs'
import { expect, it, vi } from 'vitest'
import { draftLesson, SAMPLE_NOTES } from './draft'

vi.mock('node:fs', () => ({ readFileSync: vi.fn() }))

const file = 'lesson.mdx'
const draft = draftLesson({
  unitTitle: 'Example', unitIndex: 0, moduleIndex: 0, locale: 'en',
  objective: 'Complete a task', notes: SAMPLE_NOTES,
})
const warning = draft.replace('Run it in your head', 'word '.repeat(26) + 'Run it in your head')
const warningLine = warning.split('\n').findIndex(line => line.startsWith('word word')) + 1

it.each([
  { source: draft, code: 0, diagnostic: undefined },
  { source: warning, code: 0, diagnostic: `${file}:${warningLine} warning long-sentence` },
  { source: warning.replace(/^---\ntitle:.*\n/, '---\n'), code: 1, diagnostic: `${file}:1 error frontmatter-title` },
])('prints located diagnostics and sets exit code $code', async ({ source, code, diagnostic }) => {
  vi.resetModules()
  vi.mocked(readFileSync).mockReturnValue(source)
  const stderr = vi.spyOn(console, 'error').mockImplementation(() => {})
  const stdout = vi.spyOn(console, 'log').mockImplementation(() => {})
  const argv = process.argv
  const exitCode = process.exitCode
  try {
    process.argv = [...argv.slice(0, 2), file, 'en']
    await import('../../scripts/review-lesson')
    expect(process.exitCode).toBe(code)
    if (diagnostic) expect(stderr).toHaveBeenCalledWith(expect.stringContaining(diagnostic))
    else expect(stderr).not.toHaveBeenCalled()
    expect(stdout).toHaveBeenCalledWith(expect.stringContaining('--- DRAFT ---'))
  } finally {
    process.argv = argv
    process.exitCode = exitCode
    stderr.mockRestore()
    stdout.mockRestore()
  }
})
