import { academyPageUrl } from '@/lib/academy/registry'

// packs/living-practice/materials.ts
// Минимальный честный манифест материалов: у курса нет шаблонов и инструментов —
// только ссылки на академию и внутренние страницы курса.
import type { Bi } from './course.config'

export type MaterialKind = 'template' | 'link' | 'tool'

export interface Material {
  kind: MaterialKind
  title: Bi
  description?: Bi
  href: string
  hrefRu?: string
  /** True for off-site links (open in a new tab). Keep in sync with the href. */
  external?: boolean
}

export interface MaterialGroup {
  label: Bi
  items: Material[]
}

/** http(s):// → external; anything else (relative path) is internal. */
export function isExternalHref(href: string): boolean {
  return /^https?:\/\//.test(href)
}

export const COURSE_MATERIALS: MaterialGroup[] = [
  {
    label: { ru: 'Из курса', en: 'From the course' },
    items: [
      { kind: 'link', title: { ru: 'Памятка', en: 'Pocket list' }, href: '/cheatsheet/' },
      { kind: 'link', title: { ru: 'Карта курса', en: 'Course map' }, href: '/roadmap/' },
    ],
  },
  {
    label: { ru: 'Ссылки', en: 'Links' },
    items: [
      {
        kind: 'link',
        title: { ru: 'Манифест школы синергемы', en: 'The Synergema School manifesto' },
        description: {
          ru: 'Откуда этот курс и на каких правилах стоит академия',
          en: 'Where this course comes from and the rules the academy stands on',
        },
        href: academyPageUrl('en'),
        hrefRu: academyPageUrl('ru'),
        external: true,
      },
      {
        kind: 'link',
        title: { ru: 'Правила дома', en: 'House rules' },
        description: {
          ru: 'Правила академии: слова имеют происхождение, выход ничего не стоит',
          en: 'The academy rules: words have origins, the exit costs nothing',
        },
        href: academyPageUrl('en', 'rules'),
        hrefRu: academyPageUrl('ru', 'rules'),
        external: true,
      },
    ],
  },
]
