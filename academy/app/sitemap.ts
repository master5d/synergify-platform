import type { MetadataRoute } from 'next'
import { shellUrl } from '../lib/paths'
import { liveEmbeddedCourseUrls } from '../lib/registry'
import { publicShellPages } from '../lib/shell-pages'

export const dynamic = 'force-static'

export default function sitemap(): MetadataRoute.Sitemap {
  const shell = publicShellPages.map((name) => ({
    en: shellUrl('en', name),
    ru: shellUrl('ru', name),
  }))
  const courses = liveEmbeddedCourseUrls()
  return [...shell, ...courses].flatMap(({ en, ru }) =>
    [en, ru].map((url) => ({ url, alternates: { languages: { en, ru, 'x-default': en } } })),
  )
}
