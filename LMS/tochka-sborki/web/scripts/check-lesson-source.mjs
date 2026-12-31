import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'

const out = process.argv[2] || 'out'
const preview = process.env.AUTHOR_PREVIEW === '1' && process.env.COURSE_MIRROR !== '1'
if (preview) {
  console.warn('Author preview contains local editor links. Do not publish this export.')
} else {
  let pages = 0
  for (const entry of readdirSync(out, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile() || !/\.(?:html?|[cm]?js|txt|json|map|rsc)$/i.test(entry.name)) continue
    if (/\.html$/i.test(entry.name)) pages++
    const path = join(entry.parentPath, entry.name)
    const text = readFileSync(path, 'utf8').replace(/\\+\/|\\+/g, '/')
    if (/data-src\b|vscode:\/\/file\/|\/content\/(?:ru|en)\/[^"'\s]+\.mdx|\/lib\/speech\/lessons\.ts\b/i.test(text)) {
      console.error('Author source leaked into', relative(out, path))
      process.exitCode = 1
    }
  }
  if (!pages) throw new Error('No exported HTML to check')
  if (!process.exitCode) console.log('check-lesson-source: clean')
}
