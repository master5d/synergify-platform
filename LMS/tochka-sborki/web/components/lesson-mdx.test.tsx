import { afterEach, describe, expect, it, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { renderToStaticMarkup } from 'react-dom/server'
import { compileMDX } from 'next-mdx-remote/rsc'
import { getAllModules, getUnitContent } from '@/lib/content'
import { CONTENT_ROOT, PACK_SLUG } from '@/lib/pack'
import { lessonSource, remarkLessonSource } from '@/lib/authoring/lesson-source'
import { getSpeechProse, writtenSpeechSlugs } from '@/lib/speech/lessons'
import { bindPretestPhase } from './pretest-bound'
import { mdxComponents } from './mdx-components'
import { LessonMdx } from './lesson-mdx'
import { SourceClick } from './source-click'

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('lesson preview', () => {
  it('preserves the MDX line through the Phase binding and the styled Markdown elements', async () => {
    const file = 'sample/content/en/01-intro/u1.mdx'
    const { content } = await compileMDX({
      source: '<Phase type="activation">\r\n\r\n## Heading\r\n\r\nText **here**.\r\n\r\n</Phase>',
      components: { ...mdxComponents, Phase: bindPretestPhase(false, 'en') },
      options: { mdxOptions: { remarkPlugins: [[remarkLessonSource, { file, offset: 5, editor: '' }]] } },
    })
    const html = renderToStaticMarkup(content)
    expect(html).toContain('id="phase-1"')
    expect(html).toContain(`<div data-src="${file}:6"`)
    expect(html).toContain(`<h2 data-src="${file}:8"`)
    expect(html).toContain(`<p data-src="${file}:10"`)
  })

  it('counts the real YAML prefix and uses the selected pack, including in production preview', () => {
    const mod = getAllModules('en')[0]
    const unit = mod.units[0].slug
    const lesson = `en/${mod.slug}/${unit}`
    const { content } = getUnitContent(mod.slug, unit, 'en')
    const raw = readFileSync(join(CONTENT_ROOT, lesson + '.mdx'), 'utf8')
    vi.stubEnv('COURSE_MIRROR', '').stubEnv('NEXT_PUBLIC_COURSE_MIRROR', '')
    vi.stubEnv('NODE_ENV', 'development').stubEnv('AUTHOR_PREVIEW', '')
    const preview = lessonSource(content, lesson)!
    expect(preview.file).toBe(`${PACK_SLUG}/content/${lesson}.mdx`)
    expect(preview.editor).toMatch(/^vscode:\/\/file\//)
    expect(preview.editor.endsWith('/packs/' + preview.file)).toBe(true)
    expect(raw.split('\n').slice(preview.offset).join('\n')).toEqual(content)
    vi.stubEnv('NODE_ENV', 'production')
    expect(lessonSource(content, lesson)).toBeNull()
    vi.stubEnv('AUTHOR_PREVIEW', '1')
    expect(lessonSource(content, lesson)).toEqual(preview)
    vi.stubEnv('COURSE_MIRROR', '1')
    expect(lessonSource(content, lesson)).toBeNull()
  })

  it('keeps prose anchors public without preview data in production and on a mirror', async () => {
    for (const mode of ['', '1']) {
      vi.stubEnv('NODE_ENV', 'production')
      vi.stubEnv('COURSE_MIRROR', mode).stubEnv('AUTHOR_PREVIEW', mode)
      const mdx = LessonMdx({ lesson: 'en/test', source: '# Start\n\n## Next\n\nBody', prose: true, components: mdxComponents })
      // next-mdx-remote loaded the test JSX runtime at import. Compile with that same runtime.
      vi.unstubAllEnvs()
      const html = renderToStaticMarkup((await compileMDX(mdx.props)).content)
      expect(html).toContain('id="section-2"')
      expect(html).not.toMatch(/data-src|vscode:|\.mdx/)
    }
  })

  it('locates the isolated speech prose in its real source', () => {
    vi.stubEnv('NODE_ENV', 'development').stubEnv('COURSE_MIRROR', '').stubEnv('NEXT_PUBLIC_COURSE_MIRROR', '')
    for (const slug of writtenSpeechSlugs()) {
      for (const locale of ['ru', 'en'] as const) {
        const body = getSpeechProse(slug, locale)!
        expect(lessonSource(body, 'speech')?.file, slug).toBe('lib/speech/lessons.ts')
      }
    }
  })

  it('only intercepts Alt+click on a source line of this lesson', () => {
    const assign = vi.fn()
    vi.stubGlobal('window', { location: { assign } })
    class Target {
      value = 'unit.mdx:17'
      closest(selector: string) { return selector === '[data-src]' ? this : null }
      getAttribute(name: string) { return name === 'data-src' ? this.value : null }
    }
    vi.stubGlobal('Element', Target)
    const target = new Target()
    const event = { target, altKey: false, preventDefault: vi.fn(), stopPropagation: vi.fn() }
    const click = SourceClick({ editor: 'vscode://file/course/unit.mdx', file: 'unit.mdx', attribute: 'data-src', children: null }).props.onClickCapture
    click(event)
    event.altKey = true
    target.value = 'other.mdx:17'
    click(event)
    expect(assign).not.toHaveBeenCalled()
    expect(event.preventDefault).not.toHaveBeenCalled()
    target.value = 'unit.mdx:17'
    click(event)
    expect(assign).toHaveBeenCalledWith('vscode://file/course/unit.mdx:17')
    expect(event.preventDefault).toHaveBeenCalled()
    expect(event.stopPropagation).toHaveBeenCalled()
  })
})
