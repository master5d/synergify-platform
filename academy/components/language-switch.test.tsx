import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, expect, it, vi } from 'vitest'
import { LanguageSwitch } from './language-switch'

afterEach(() => { vi.unstubAllGlobals() })

it.each(['en', 'ru'] as const)('keeps a static link and reads the current suffix on click (%s)', locale => {
  const path = locale === 'en' ? '/tools/menu/' : '/ru/tools/menu/'
  const target = locale === 'en' ? '/ru/tools/menu/' : '/tools/menu/'
  const link = LanguageSwitch({ locale, path, label: 'Switch' })
  expect(renderToStaticMarkup(link)).toContain(`href="${target}"`)
  const location = { search: '?print=1', hash: '#data=abc' }
  vi.stubGlobal('window', { location })
  const currentTarget = { href: target }
  link.props.onClick({ currentTarget })
  expect(currentTarget.href).toBe(target + '?print=1#data=abc')
  location.search = ''
  location.hash = '#data=xyz'
  link.props.onClick({ currentTarget })
  expect(currentTarget.href).toBe(target + '#data=xyz')
})
