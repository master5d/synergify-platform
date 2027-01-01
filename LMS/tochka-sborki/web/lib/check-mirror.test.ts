import { describe, it, expect } from 'vitest'
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { checkMirror, SERVER_ROUTES } from '../scripts/check-mirror.mjs'
import { MIRROR_SERVER_ROUTES } from './mirror'

const CLOSED_HEAD = '<meta name="robots" content="noindex, nofollow"/>'
const page = (body: string, head = '') => `<html><head>${head}</head><body><div data-mirror-banner></div>${body}</body></html>`

function fixture(files: Record<string, string>): string {
  const dir = mkdtempSync(join(tmpdir(), 'mirror-'))
  for (const [rel, content] of Object.entries(files)) {
    mkdirSync(join(dir, rel, '..'), { recursive: true })
    writeFileSync(join(dir, rel), content)
  }
  return dir
}

describe('checkMirror', () => {
  it('список серверных маршрутов в скрипте равен MIRROR_SERVER_ROUTES', () => {
    expect([...SERVER_ROUTES].sort()).toEqual([...MIRROR_SERVER_ROUTES].sort())
  })
  it('чистая сборка — нарушений нет', () => {
    const dir = fixture({
      'index.html': page('<a href="/ts-gitbook/roadmap/">x</a><script src="/ts-gitbook/_next/a.js"></script>'),
      'login/index.html': page('<main data-mirror-stub></main>'),
    })
    expect(checkMirror(dir, '/ts-gitbook')).toEqual([])
  })
  it('iframe-встройка walkthroughs/ — плашка не нужна', () => {
    const ok = fixture({ 'walkthroughs/a.html': '<html><head></head><body>w</body></html>' })
    expect(checkMirror(ok, '/ts-gitbook')).toEqual([])
  })
  it('noindex — нарушение, кроме страниц, закрытых и на основном сайте', () => {
    const ok = fixture({
      '404.html': page('', CLOSED_HEAD),
      '404/index.html': page('', CLOSED_HEAD),
      'en/offline/index.html': page('', CLOSED_HEAD),
      'alumni/index.html': page('<main data-mirror-stub></main>', CLOSED_HEAD),
      'certificate/verify/index.html': page('<main data-mirror-stub></main>', CLOSED_HEAD),
    })
    expect(checkMirror(ok, '/ts-gitbook')).toEqual([])
    const bad = fixture({ 'lessons/x/index.html': page('', CLOSED_HEAD) })
    expect(checkMirror(bad, '/ts-gitbook')).toEqual(['lessons/x/index.html: закрыта от поиска (noindex)'])
  })
  it('ловит ссылку без префикса, noindex, нет плашки, telegram, sitemap, серверную страницу без заглушки', () => {
    const dir = fixture({
      'index.html': page('<a href="/roadmap/">x</a><script src="https://telegram.org/js/telegram-web-app.js"></script>', CLOSED_HEAD),
      'cheatsheet/index.html': '<html><head></head><body>no banner</body></html>',
      'dashboard/index.html': page('<main>secret</main>'),
      'sitemap.xml': '<urlset/>',
    })
    const issues = checkMirror(dir, '/ts-gitbook').join('\n')
    expect(issues).toMatch(/index\.html: ссылка без префикса: \/roadmap\//)
    expect(issues).toMatch(/index\.html: закрыта от поиска/)
    expect(issues).toMatch(/cheatsheet\/index\.html: нет плашки зеркала/)
    expect(issues).toMatch(/index\.html: telegram\.org/)
    expect(issues).toMatch(/sitemap\.xml/)
    expect(issues).toMatch(/dashboard\/index\.html: серверная страница без заглушки/)
  })
  it('ссылка на базу знаний в Notion (notion.site / notion.so) в зеркале — нарушение, упоминание в тексте — нет', () => {
    const bad = fixture({ 'index.html': page('<a href="https://synergify.notion.site/40d96060a52d81f3b3fedd4be382f733">kb</a><a href="https://www.notion.so/x">x</a>') })
    const issues = checkMirror(bad, '/ts-gitbook').join('\n')
    expect(issues).toMatch(/index\.html: ссылка на Notion \(notion\.site\)/)
    expect(issues).toMatch(/index\.html: ссылка на Notion \(notion\.so\)/)
    const ok = fixture({ 'index.html': page('<p>Ведём заметки в Notion (notion.so) и Obsidian.</p>') })
    expect(checkMirror(ok, '/ts-gitbook')).toEqual([])
  })
})
