import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { SourceFunnel } from './source-funnel'

it('renders source input as text and labels the two aggregate rows separately', () => {
  const counts = { registered: 4, started: 3, moduleOne: 2, completed: 1 }
  const html = renderToStaticMarkup(<SourceFunnel courses={{ course: [
    { source: '<entry&code>', ...counts },
    { source: null, ...counts },
    { source: null, other: true, ...counts },
  ] }} />)
  expect(html).toContain('&lt;entry&amp;code&gt;')
  expect(html).not.toContain('<entry')
  expect(html).toContain('Без источника')
  expect(html).toContain('Прочие')
})
