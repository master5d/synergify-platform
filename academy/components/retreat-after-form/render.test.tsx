import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import RuPage from '../../app/instrumenty/anketa-posle/page'
import EnPage from '../../app/en/instrumenty/anketa-posle/page'
import sitemap from '../../app/sitemap'

describe('post-retreat form routes', () => {
  it.each([
    { Page: RuPage, prefix: '', title: 'Анкета после ретрита', upload: 'Загрузить CSV' },
    { Page: EnPage, prefix: '/en', title: 'Post-retreat form', upload: 'Upload CSV' },
  ])('renders the builder and local guest-form link ($title)', ({ Page, prefix, title, upload }) => {
    const html = renderToStaticMarkup(<Page />)
    expect(html).toContain(title)
    expect(html).toContain(upload)
    expect(html).toContain(`href="${prefix}/instrumenty/anketa-gostya/"`)
    expect(html).toContain('class="gf-print-form"')
  })

  it('includes the Russian URL and the English alternate in the sitemap', () => {
    const ru = 'https://academy.synergify.com/instrumenty/anketa-posle/'
    const en = 'https://academy.synergify.com/en/instrumenty/anketa-posle/'
    expect(sitemap().find((entry) => entry.url === ru)?.alternates?.languages).toMatchObject({ ru, en })
  })
})
