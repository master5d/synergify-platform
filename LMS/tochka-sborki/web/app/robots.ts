import type { MetadataRoute } from 'next'
import { COURSE } from '@/lib/course'
import { IS_MIRROR } from '@/lib/mirror'

export const dynamic = 'force-static'

const BASE = COURSE.domain

export default function robots(): MetadataRoute.Robots {
  // Зеркало открыто для поиска [owner 2026-12-31 «открой оба»]; основной адрес называет canonical (lib/mirror.ts).
  if (IS_MIRROR) return { rules: { userAgent: '*', allow: '/' } }
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      // Auth-gated / private routes — keep out of the index.
      disallow: ['/dashboard/', '/character/', '/login/', '/quest-intake/', '/admin/', '/dungeon/', '/exercises/', '/offline/', '/alumni/'],
    },
    sitemap: `${BASE}/sitemap.xml`,
    host: BASE,
  }
}
