import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import RuPage from '../../app/ru/tools/after-form/page'
import EnPage from '../../app/tools/after-form/page'
import sitemap from '../../app/sitemap'

describe('post-retreat form routes', () => {
  it.each([
    { Page: RuPage, prefix: '/ru', title: 'Анкета после ретрита', upload: 'Загрузить CSV' },
    { Page: EnPage, prefix: '', title: 'Post-retreat form', upload: 'Upload CSV' },
  ])('renders the builder and local guest-form link ($title)', ({ Page, prefix, title, upload }) => {
    const html = renderToStaticMarkup(<Page />)
    expect(html).toContain(title)
    expect(html).toContain(upload)
    expect(html).toContain(`href="${prefix}/tools/guest-form/"`)
    expect(html).toContain('class="gf-print-form"')
  })

  it('includes the Russian URL and the English alternate in the sitemap', () => {
    const ru = 'https://synergify.com/ru/tools/after-form/'
    const en = 'https://synergify.com/tools/after-form/'
    expect(sitemap().find((entry) => entry.url === ru)?.alternates?.languages).toMatchObject({ ru, en })
  })
})
