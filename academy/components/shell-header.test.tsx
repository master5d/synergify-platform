import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it, vi } from 'vitest'
import { usePathname } from 'next/navigation'
import RootLayout from '../app/layout'
import { getDictionary } from '../lib/dictionaries'
import { otherLocalePath, shellPath } from '../lib/paths'
import { shellPaths } from '../lib/shell-pages'

vi.mock('next/navigation', () => ({ usePathname: vi.fn() }))
vi.mock('next/font/local', () => ({ default: () => ({ variable: 'font' }) }))

function renderShell(path: string) {
  vi.mocked(usePathname).mockReturnValue(path)
  return renderToStaticMarkup(<RootLayout><main>Page content</main></RootLayout>)
}

it('every inner page shows the academy name and the language switch', () => {
  for (const path of shellPaths.filter((path) => path !== '/' && path !== '/ru/')) {
    const locale = path.startsWith('/ru/') ? 'ru' : 'en'
    const other = locale === 'en' ? 'ru' : 'en'
    const home = shellPath(locale, '')
    const { fullName, nav } = getDictionary(locale).academy
    const html = renderShell(path)
    const header = html.match(/<header\b.*?<\/header>/)?.[0] ?? ''
    expect(header, path).toContain(`href="${home}">${fullName}</a>`)
    for (const section of ['path', 'masters', 'rules'] as const) {
      expect(header, path).toContain(`href="${home}#${section}">${nav[section]}</a>`)
    }
    const switchLink = `href="${otherLocalePath(path)}" lang="${other}" hrefLang="${other}">${nav.language}</a>`
    expect(header, path).toContain(switchLink)
    expect(html.split(switchLink), path).toHaveLength(2)
    expect(html.indexOf(header)).toBeLessThan(html.indexOf('<main>'))
  }
})

it('the root layout leaves the home and course headers to their pages', () => {
  for (const path of ['/', '/ru/', '/silence/', '/retreat/en/', '/one-to-one/']) {
    expect(renderShell(path), path).not.toContain('<header')
  }
})
