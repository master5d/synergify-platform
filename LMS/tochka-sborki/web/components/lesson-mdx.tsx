import type { MDXComponents } from 'mdx/types'
import { MDXRemote } from 'next-mdx-remote/rsc'
import remarkGfm from 'remark-gfm'
import { lessonSource, remarkLessonSource } from '@/lib/authoring/lesson-source'
import type { PluggableList } from 'unified'
import type { Root } from 'mdast'
import { visit } from 'unist-util-visit'
import { SourceClick } from './source-click'

// Public, ordinal anchors for prose. These contain no source metadata.
function remarkSections() {
  return (tree: Root) => {
    let section = 0
    visit(tree, 'heading', node => {
      node.data ??= {}
      node.data.hProperties = { ...node.data.hProperties, id: `section-${++section}` }
    })
  }
}

export function LessonMdx({ source, lesson, components, prose }: {
  prose?: boolean
  source: string
  lesson: string
  components?: MDXComponents
}) {
  const preview = lessonSource(source, lesson)
  const remarkPlugins: PluggableList = [remarkGfm]
  if (prose) remarkPlugins.push(remarkSections)
  if (preview) remarkPlugins.push([remarkLessonSource, preview])
  const content = <MDXRemote source={source} components={components} options={{ mdxOptions: { remarkPlugins } }} />
  return preview
    ? <SourceClick attribute="data-src" file={preview.file} editor={preview.editor}>{content}</SourceClick>
    : content
}
