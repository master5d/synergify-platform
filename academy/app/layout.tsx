import type { Metadata } from 'next'
import localFont from 'next/font/local'
import { getAcademy } from '../lib/registry'
import { RUSSIAN_PREFIX, SITE } from '../lib/paths'
import { shellPaths } from '../lib/shell-pages'
import { LanguageSwitch } from '../components/language-switch'
import './globals.css'

// Шрифты академии (дизайн «weave»): Comfortaa — имя академии, Unbounded — дисплей,
// Onest — текст. Файлы в репо (app/fonts, OFL; как собраны — app/fonts/README.md):
// сборка не ходит в сеть за шрифтами, на проде ноль внешних запросов.
const comfortaa = localFont({
  src: './fonts/Comfortaa-wght.woff2',
  weight: '300 700',
  variable: '--font-wordmark',
  display: 'swap',
})
const unbounded = localFont({
  src: './fonts/Unbounded-wght.woff2',
  weight: '200 400',
  variable: '--font-display',
  display: 'swap',
})
const onest = localFont({
  src: './fonts/Onest-wght.woff2',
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

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${comfortaa.variable} ${unbounded.variable} ${onest.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: LANG_SCRIPT }} />
      </head>
      <body>
        {children}
        <div style={{ padding: '1rem 1.25rem', textAlign: 'center' }}><LanguageSwitch paths={shellPaths} /></div>
      </body>
    </html>
  )
}
