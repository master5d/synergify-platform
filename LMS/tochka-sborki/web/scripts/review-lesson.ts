// scripts/review-lesson.ts
// Review a lesson-draft MDX file: run structural (validateDraftMdx) + readability
// (lintReadability) checks, print findings to stderr, and print
// a polish prompt to stdout for the author's agent.
// Run from web/:  npx --yes tsx scripts/review-lesson.ts <mdx-file> [ru|en]
import { readFileSync } from 'node:fs'
import { validateDraftMdx, normalizeEol } from '../lib/authoring/draft'
import { lintReadability, buildPolishPrompt } from '../lib/authoring/review'
import { formatFinding } from '../lib/authoring/finding'

const [mdxFile, localeArg] = process.argv.slice(2)
const locale: 'ru' | 'en' = localeArg === 'en' ? 'en' : 'ru'

if (!mdxFile) {
  console.error('<arguments>:1 error usage review-lesson.ts <mdx-file> [ru|en]')
  process.exit(1)
}

let mdx: string
try {
  // CRLF/BOM → LF: иначе фронтматтер Windows-чекаута не парсится («missing title»).
  mdx = normalizeEol(readFileSync(mdxFile, 'utf8'))
} catch {
  console.error(`${mdxFile}:1 error read-file cannot read lesson`)
  process.exit(1)
}

const findings = [...validateDraftMdx(mdx, mdxFile), ...lintReadability(mdx, mdxFile)]
for (const issue of findings) console.error(formatFinding(issue))
console.log(buildPolishPrompt(mdx, findings, locale))
process.exitCode = findings.some(issue => issue.level === 'error') ? 1 : 0
