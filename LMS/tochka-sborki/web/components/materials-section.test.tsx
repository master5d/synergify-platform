import { expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { assetPath } from '@/lib/base-path'
import type { MaterialGroup } from '@/lib/materials'
import { MaterialsSection } from './materials-section'

const title = { en: 'Resource', ru: 'Материал' }
const groups: MaterialGroup[] = [{ label: title, items: [
  { title, kind: 'link', href: '/roadmap/?q=1#start' },
  { title, kind: 'tool', href: '/cheatsheet/' },
  { title, kind: 'template', href: '/materials/menu.csv' },
  { title, kind: 'link', href: '/install.sh' },
  { title, kind: 'link', href: 'https://example.org/', external: true },
] }]

it.each(['ru', 'en'] as const)('localizes only internal pages (%s)', locale => {
  const html = renderToStaticMarkup(<MaterialsSection groups={groups} locale={locale} />)
  const prefix = locale === 'en' ? '/en' : ''
  // Next Link normalizes trailing slashes in the test environment.
  expect(html).toContain(`href="${prefix}/roadmap?q=1#start"`)
  expect(html).toContain(`href="${prefix}/cheatsheet"`)
  expect(html).toContain(`href="${assetPath('/materials/menu.csv')}" download`)
  expect(html).toContain('href="/install.sh"')
  expect(html).toContain('href="https://example.org/" target="_blank"')
})
