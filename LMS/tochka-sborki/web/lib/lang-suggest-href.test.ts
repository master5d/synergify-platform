import { readFileSync } from 'node:fs'
import { afterEach, describe, expect, it, vi } from 'vitest'

// switchedHref обязан нести префикс курса: usePathname его не содержит (зеркало: /ts-gitbook).
describe('lang-suggest-banner: switchedHref', () => {
  afterEach(() => { vi.unstubAllEnvs(); vi.resetModules() })

  it('с префиксом курса', async () => {
    vi.stubEnv('NEXT_PUBLIC_COURSE_BASE_PATH', '/ts-gitbook')
    vi.resetModules()
    const { switchedHref } = await import('../components/lang-suggest-banner')
    expect(switchedHref('/lessons/a/', 'ru', 'en')).toBe('/ts-gitbook/en/lessons/a/')
    expect(switchedHref('/en/', 'en', 'ru')).toBe('/ts-gitbook/')
  })

  it('без префикса — как раньше (основная сборка)', async () => {
    vi.stubEnv('NEXT_PUBLIC_COURSE_BASE_PATH', '')
    vi.resetModules()
    const { switchedHref } = await import('../components/lang-suggest-banner')
    expect(switchedHref('/lessons/a/', 'ru', 'en')).toBe('/en/lessons/a/')
  })
})

describe('страница из письма одна на оба языка', () => {
  it('баннер на ней не предлагает адрес, которого нет', async () => {
    const { offersSwitch } = await import('../components/lang-suggest-banner')
    expect(offersSwitch('/auth/verify/')).toBe(false)
    expect(offersSwitch('/login/')).toBe(true)
  })

  it('переключатель в шапке ведёт с неё на вход, с 404 на главную', async () => {
    const { switchablePath } = await import('../components/nav')
    expect(switchablePath('/auth/verify/')).toBe('/login/')
    expect(switchablePath('/_not-found/')).toBe('/')
    expect(switchablePath('/en/_not-found/')).toBe('/en/')
    expect(switchablePath('/en/syllabus/')).toBe('/en/syllabus/')
  })

  it('выход оставляет в своём курсе, а не на корне домена', () => {
    const nav = readFileSync(new URL('../components/nav.tsx', import.meta.url), 'utf8')
    expect(nav).toContain('window.location.replace(pagePath(homeHref))')
    expect(nav.match(/window\.location\.replace\(/g)).toHaveLength(1)
  })
})
