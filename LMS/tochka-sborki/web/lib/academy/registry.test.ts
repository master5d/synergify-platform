import { describe, expect, it } from 'vitest'
import { REGISTRY, validateRegistry, resolveCourses, resolveOtherCourses, type AcademyRegistry } from './registry'
import { COURSE } from '@/lib/course'
import { getDictionary } from '@/lib/dictionaries'
import { PACK_SLUG } from '@/lib/pack'

/** Fresh valid registry per test — mutate freely. */
function sample(): AcademyRegistry {
  return structuredClone({
    academy: {
      name: 'Synergema Authentica Starseed Holon Academy',
      fullName: { ru: 'Академия', en: 'Academy' },
      url: null,
      org: { name: 'Synergify n-Labs' },
    },
    courses: [
      {
        slug: 'tochka-sborki',
        name: { ru: 'Точка Сборки', en: 'Tochka Sborki' },
        tagline: { ru: 'курс по vibe-кодингу', en: 'a course on vibe coding' },
        url: 'https://ai.synergify.com',
        status: 'live' as const,
        locales: ['ru', 'en'] as const,
      },
    ],
  }) as AcademyRegistry
}

describe('validateRegistry', () => {
  it('accepts a valid registry', () => {
    expect(validateRegistry(sample())).toEqual([])
  })

  it('flags empty academy.name', () => {
    const r = sample()
    r.academy.name = '  '
    expect(validateRegistry(r)).toContain('academy.name is empty')
  })

  it('flags academy.fullName missing a locale', () => {
    const r = sample()
    r.academy.fullName.en = ''
    expect(validateRegistry(r)).toContain('academy.fullName must be non-empty in ru and en')
  })

  it('flags academy.url with trailing slash', () => {
    const r = sample()
    r.academy.url = 'https://academy.example.com/'
    expect(validateRegistry(r)).toContain('academy.url must be null or https:// without trailing slash')
  })

  it('flags empty academy.org.name', () => {
    const r = sample()
    r.academy.org.name = '  '
    expect(validateRegistry(r)).toContain('academy.org.name is empty')
  })

  it('flags a bad slug', () => {
    const r = sample()
    r.courses[0].slug = 'Tochka_Sborki'
    expect(validateRegistry(r)).toContain('courses[Tochka_Sborki]: slug must match ^[a-z0-9-]+$')
  })

  it('flags duplicate slugs', () => {
    const r = sample()
    r.courses.push(structuredClone(r.courses[0]))
    expect(validateRegistry(r)).toContain('courses[tochka-sborki]: duplicate slug')
  })

  it('flags a course name missing a locale', () => {
    const r = sample()
    r.courses[0].name.ru = ''
    expect(validateRegistry(r)).toContain('courses[tochka-sborki]: name must be non-empty in ru and en')
  })

  it('flags a course tagline missing a locale', () => {
    const r = sample()
    r.courses[0].tagline.en = '   '
    expect(validateRegistry(r)).toContain('courses[tochka-sborki]: tagline must be non-empty in ru and en')
  })

  it('flags a non-https course url', () => {
    const r = sample()
    r.courses[0].url = 'http://ai.synergify.com'
    expect(validateRegistry(r)).toContain('courses[tochka-sborki]: url must be https:// without trailing slash')
  })

  it('flags an unknown status', () => {
    const r = sample()
    ;(r.courses[0] as { status: string }).status = 'archived'
    expect(validateRegistry(r)).toContain('courses[tochka-sborki]: status must be one of live, coming-soon')
  })

  it('flags empty locales', () => {
    const r = sample()
    ;(r.courses[0] as unknown as { locales: string[] }).locales = []
    expect(validateRegistry(r)).toContain('courses[tochka-sborki]: locales must be a non-empty subset of ru, en')
  })

  it('flags an unknown locale', () => {
    const r = sample()
    ;(r.courses[0] as unknown as { locales: string[] }).locales = ['ru', 'de']
    expect(validateRegistry(r)).toContain('courses[tochka-sborki]: locales must be a non-empty subset of ru, en')
  })

  it('flags a registry with no live course', () => {
    const r = sample()
    r.courses[0].status = 'coming-soon'
    expect(validateRegistry(r)).toContain('registry must contain at least one live course')
  })
})

describe('REGISTRY (committed LMS/registry.json)', () => {
  it('round-trips validation cleanly', () => {
    expect(validateRegistry(REGISTRY)).toEqual([])
  })
})

describe('academy.org sacred shape', () => {
  it('carries a name only — no nonprofit/legal-status keys', () => {
    expect(Object.keys(REGISTRY.academy.org)).toEqual(['name'])
    expect(REGISTRY.academy.org.name).toBe('Synergify n-Labs')
  })
})

describe('resolveCourses', () => {
  it('localizes ru', () => {
    const [c] = resolveCourses('ru', sample())
    expect(c).toEqual({
      slug: 'tochka-sborki',
      name: 'Точка Сборки',
      tagline: 'курс по vibe-кодингу',
      url: 'https://ai.synergify.com/',
      status: 'live',
    })
  })

  it('localizes en', () => {
    const [c] = resolveCourses('en', sample())
    expect(c.name).toBe('Tochka Sborki')
    expect(c.tagline).toBe('a course on vibe coding')
  })

  it('defaults to REGISTRY and preserves order', () => {
    const list = resolveCourses('ru')
    expect(list.map((c) => c.slug)).toEqual(REGISTRY.courses.map((c) => c.slug))
  })
})

describe('COURSE ↔ registry drift-guard', () => {
  // Параметризовано по активному pack'у (S5, второй жилец): для tochka-sborki
  // проверка идентична прежней захардкоженной.
  const entry = REGISTRY.courses.find((c) => c.slug === PACK_SLUG)

  it('this course is registered', () => {
    expect(entry).toBeDefined()
  })

  it('registry entry matches lib/course COURSE', () => {
    expect(entry!.url).toBe(COURSE.domain)
    expect(entry!.name.ru).toBe(COURSE.name)
    expect([...entry!.locales]).toEqual([...COURSE.locales])
  })
})

describe('resolveOtherCourses', () => {
  it('returns the final address of every course in both languages', () => {
    const addresses = (locale: 'ru' | 'en') =>
      Object.fromEntries(resolveOtherCourses(locale, '').map(({ slug, url }) => [slug, url]))

    expect(addresses('ru')).toEqual({
      'tochka-sborki': 'https://ai.synergify.com/',
      'living-practice': 'https://synergify.com/silence/',
      retreat: 'https://synergify.com/retreat/',
      'one-to-one': 'https://synergify.com/one-to-one/',
    })
    expect(addresses('en')).toEqual({
      'tochka-sborki': 'https://ai.synergify.com/en/',
      'living-practice': 'https://synergify.com/silence/en/',
      retreat: 'https://synergify.com/retreat/en/',
      'one-to-one': 'https://synergify.com/one-to-one/en/',
    })
  })

  it('returns exactly the live non-self courses of the committed REGISTRY', () => {
    // Для tochka-sborki (единственный live-курс) это по-прежнему [] — dark-ship.
    const expected = REGISTRY.courses
      .filter((c) => c.status === 'live' && c.url !== COURSE.domain)
      .map((c) => c.slug)
    expect(resolveOtherCourses('ru', COURSE.domain).map((c) => c.slug)).toEqual(expected)
  })

  it('filters self by url', () => {
    const r = sample()
    r.courses.push({
      slug: 'second-course',
      name: { ru: 'Второй курс', en: 'Second Course' },
      tagline: { ru: 'о чём-то ещё', en: 'about something else' },
      url: 'https://second.example.com',
      status: 'live',
      locales: ['ru', 'en'],
    })
    const others = resolveOtherCourses('en', 'https://ai.synergify.com', r)
    expect(others.map((c) => c.slug)).toEqual(['second-course'])
    expect(others[0].name).toBe('Second Course')
  })

  it('excludes coming-soon courses', () => {
    const r = sample()
    r.courses.push({
      slug: 'second-course',
      name: { ru: 'Второй курс', en: 'Second Course' },
      tagline: { ru: 'о чём-то ещё', en: 'about something else' },
      url: 'https://second.example.com',
      status: 'coming-soon',
      locales: ['ru', 'en'],
    })
    expect(resolveOtherCourses('ru', 'https://ai.synergify.com', r)).toEqual([])
  })
})

describe('dictionary academy section', () => {
  it('has all keys filled in both locales', () => {
    for (const locale of ['ru', 'en'] as const) {
      const a = getDictionary(locale).academy
      expect(a.switcherLabel.trim()).not.toBe('')
      expect(a.catalogTitle.trim()).not.toBe('')
      expect(a.comingSoon.trim()).not.toBe('')
    }
  })
})
