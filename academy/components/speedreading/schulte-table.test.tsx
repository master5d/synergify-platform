import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it, vi } from 'vitest'
import { SchulteTable } from './schulte-table'

vi.mock('../../lib/speedreading/use-schulte', () => ({
  useSchulte: () => ({ state: { size: 7, best: {} }, ready: true }),
}))

it('fits seven square columns with six gaps and caps cells at 3rem', () => {
  const html = renderToStaticMarkup(<SchulteTable locale="en" />)
  expect(html).toContain('max-width:calc(21rem + 24px)')
  expect(html).toContain('grid-template-columns:repeat(7, minmax(0, 1fr))')
  expect(html.match(/aspect-ratio:1/g)).toHaveLength(49)
})
