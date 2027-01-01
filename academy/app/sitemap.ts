import type { MetadataRoute } from 'next'
import { SITE, shellPath } from '../lib/paths'
import { courseUrlPair } from '../lib/registry'
import { publicShellPages } from '../lib/shell-pages'

export const dynamic = 'force-static'

export default function sitemap(): MetadataRoute.Sitemap {
  const shell = publicShellPages.map((name) => ({
    en: SITE + shellPath('en', name),
    ru: SITE + shellPath('ru', name),
  }))
  // The existing admission gate on the silence course is handled with the course move.
  const courses = [courseUrlPair('retreat'), courseUrlPair('one-to-one')]
  return [...shell, ...courses].flatMap(({ en, ru }) =>
    [en, ru].map((url) => ({ url, alternates: { languages: { en, ru, 'x-default': en } } })),
  )
}
