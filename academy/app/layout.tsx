import type { Metadata } from 'next'
import localFont from 'next/font/local'
import { getAcademy } from '../lib/registry'
import { RUSSIAN_PREFIX, SITE, shellPath } from '../lib/paths'
import { shellPaths } from '../lib/shell-pages'
import { LanguageSwitch } from '../components/language-switch'
import './globals.css'

// The Dawn fonts are served locally. Sources and licenses are in app/fonts.
const forum = localFont({
  src: './fonts/Forum-Regular.woff2',
  weight: '400',
  variable: '--font-display',
  display: 'swap',
})
const geologica = localFont({
  src: './fonts/Geologica-wght.woff2',
  weight: '300 500',
  variable: '--font-body',
  display: 'swap',
})

// ⚠ НЕ ставить alternates.canonical здесь — root-metadata протекает на ВСЕ страницы
// и канонизирует их в корень. hreflang-пары отдаём через sitemap.
export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: getAcademy().name,
}

// Единый root-layout не даёт статический per-route lang под `output: export`,
// поэтому язык проставляется до отрисовки по префиксу пути.
const LANG_SCRIPT = `(function(){try{var prefix=${JSON.stringify(RUSSIAN_PREFIX)};if(location.pathname===prefix||location.pathname.startsWith(prefix+'/')){document.documentElement.lang='ru'}}catch(e){}})()`

// Both home pages have their own language links in the header and footer.
const interiorPaths = shellPaths.filter((path) => path !== shellPath('en', '') && path !== shellPath('ru', ''))

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${forum.variable} ${geologica.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: LANG_SCRIPT }} />
      </head>
      <body>
        {children}
        <div className="shell-language"><LanguageSwitch paths={interiorPaths} /></div>
      </body>
    </html>
  )
}
