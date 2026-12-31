import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import type { Root } from 'mdast'
import type {} from 'mdast-util-mdx-jsx'
import { visit } from 'unist-util-visit'
import { PACK_DIR, PACK_SLUG } from '../pack'

export interface LessonSource {
  file: string
  offset: number
  editor: string
}

// Only called on the server. The browser gets a fixed editor target for this lesson.
export function lessonSource(content: string, lesson: string): LessonSource | null {
  if (process.env.COURSE_MIRROR === '1' || process.env.NEXT_PUBLIC_COURSE_MIRROR === '1') return null
  if (process.env.NODE_ENV !== 'development' && process.env.AUTHOR_PREVIEW !== '1') return null

  const speech = lesson === 'speech'
  const file = speech ? 'lib/speech/lessons.ts' : `${PACK_SLUG}/content/${lesson}.mdx`
  const path = speech ? join(process.cwd(), file) : join(PACK_DIR, 'content', lesson + '.mdx')
  const raw = readFileSync(path, 'utf8').replace(/\r\n/g, '\n')
  const body = content.replace(/\r\n/g, '\n')
  // Gray-matter returns the suffix after YAML. Speech lessons are trimmed template literals.
  const start = speech ? raw.indexOf(body.replaceAll('`', '\\`')) : raw.lastIndexOf(body)
  if (!body || start < 0) return null
  const offset = raw.slice(0, start).split('\n').length - 1
  return { file, offset, editor: 'vscode://file' + pathToFileURL(path).pathname }
}

export function remarkLessonSource({ file, offset }: LessonSource) {
  return (tree: Root) => {
    visit(tree, node => {
      const line = node.position?.start.line
      if (!line) return
      const value = `${file}:${line + offset}`
      if (node.type === 'heading' || node.type === 'paragraph') {
        node.data ??= {}
        node.data.hProperties = { ...node.data.hProperties, 'data-src': value }
      } else if ((node.type === 'mdxJsxFlowElement' || node.type === 'mdxJsxTextElement') &&
                 node.name && /^(Phase|h[1-6]|p)$/.test(node.name)) {
        node.attributes.push({ type: 'mdxJsxAttribute', name: 'data-src', value })
      }
    })
  }
}
