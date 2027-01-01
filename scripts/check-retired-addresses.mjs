#!/usr/bin/env node
import { spawnSync } from 'node:child_process'

const exemptFiles = new Set([
  'scripts/check-retired-addresses.mjs',
  'academy/lib/retired-addresses.test.ts',
  'synergify/src/page.ts', // The old home remains live until cutover.
  'synergify/src/index.test.ts', // Covers the old home until cutover.
  'README.md', // Task 8 updates this documentation.
  'AGENTS.md', // Task 8 updates this documentation.
  'docs/README-internal.md', // Task 8 updates this documentation.
  'docs/features.md', // Task 8 updates this documentation.
  'docs/agents/backend.md', // Task 8 updates this documentation.
])

const retiredDomain = /academy\.synergify\.com/i
const retiredNames = 'praktika|retrit|odin-na-odin|trenazhery|instrumenty|pravila|zabota'
const slash = String.raw`(?:\\?/|%2f)`
const segmentEnd = String.raw`(?=$|${slash}|[\s?#"'\`<>),;\]}]|%(?:23|3f))`
const linkStart = String.raw`(?:\b(?:href|src|path|url)["']?\s*[:=]\s*\{?\s*["'\`]|\]\()`
const markdownReferenceStart = String.raw`^[ \t]{0,3}\[(?:\\.|[^\]\\])+\]:[ \t]*<?`
const retiredPath = new RegExp(
  String.raw`(?:(?:${slash}|${linkStart}|${markdownReferenceStart})(?:${retiredNames})${segmentEnd}|(?:^|[\s("'\`=])(?:${retiredNames})(?=${slash}))`,
  'i',
)

function exemptFile(file) {
  return exemptFiles.has(file)
    || /(?:^|\/)docs\/superpowers\//.test(file)
    || /(?:^|\/)BACKLOG\.md$/.test(file)
    || file.startsWith('docs/diagrams/')
    || file.startsWith('workers/migrations/')
}

function exemptLine(file, line) {
  return (file === 'workers/src/index.ts'
    && line.trim() === "'https://academy.synergify.com', // retired: remove at the switch-off")
    || (file === 'workers/wrangler.toml'
    && line.trim() === 'pattern = "academy.synergify.com/api/*" # retired: remove at the switch-off')
}

const gitOptions = { encoding: 'utf8', timeout: 15_000, maxBuffer: 16 * 1024 * 1024 }

function git(args, allowNoMatches = false) {
  const result = spawnSync('git', args, gitOptions)
  if (result.error) throw result.error
  if (result.stderr.trim() || (result.status !== 0 && !(allowNoMatches && result.status === 1))) {
    throw new Error(result.stderr.trim() || `git ${args[0]} exited with status ${result.status}`)
  }
  return result.stdout
}

try {
  // Git grep skips missing tracked files. Check them explicitly before scanning.
  const missing = git(['ls-files', '-z', '--deleted', '--full-name', '--', ':/'])
    .split('\0').filter(file => file && !exemptFile(file))
  if (missing.length) throw new Error(`missing tracked file: ${missing[0]}`)

  // Git finds candidate lines in tracked text. The address rules below resolve
  // path boundaries and the two temporary exceptions.
  const candidates = git([
    'grep', '-I', '-n', '-z', '-i', '-E', '--full-name',
    '-e', `${retiredDomain.source}|${retiredNames}`, '--', ':/',
  ], true)
  let findings = 0
  for (const [, file, lineNumber, line] of candidates.matchAll(/([^\0]+)\0(\d+)\0([^\n]*)\n/g)) {
    if (exemptFile(file) || exemptLine(file, line)) continue
    if (retiredDomain.test(line) || retiredPath.test(line)) {
      console.error(`${file}:${lineNumber}: retired address`)
      findings += 1
    }
  }
  if (findings) process.exitCode = 1
  else console.log('No retired addresses in tracked product files.')
} catch (error) {
  console.error(`Cannot check retired addresses: ${error.message}`)
  process.exitCode = 2
}
