import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import sitemap from '../app/sitemap'
import { otherLocalePath, shellPath } from './paths'
import { isEideticsLive } from './eidetics/course'
import { writtenEideticsSlugs } from './eidetics/lessons'
import { MY_MAP_KEY } from './format-ladder/my-map'
import { GUIDES } from './retreat-regions/regions'
import { writtenSpeedreadingSlugs } from './speedreading/lessons'

it('english lives at the root and russian under /ru/', () => {
  expect(shellPath('en', '')).toBe('/')
  expect(shellPath('ru', '')).toBe('/ru/')
  expect(shellPath('en', 'tools/guest-form')).toBe('/tools/guest-form/')
  expect(shellPath('ru', 'tools/guest-form')).toBe('/ru/tools/guest-form/')
})

it('the language switch keeps the page', () => {
  expect(otherLocalePath('/')).toBe('/ru/')
  expect(otherLocalePath('/ru')).toBe('/')
  expect(otherLocalePath('/tools/regions/shasta/')).toBe('/ru/tools/regions/shasta/')
  expect(otherLocalePath('/ru/trainers/rsvp/')).toBe('/trainers/rsvp/')
  expect(otherLocalePath('/ru/tools/menu/?print=1#data=abc')).toBe('/tools/menu/?print=1#data=abc')
})

it('no shell source holds a retired page name or an /en/ shell link', () => {
  const retired = /(?<![\w-])(?:trenazhery|instrumenty|pravila|zabota|eidetika|ryad|dvorec|anketa-gostya|anketa-posle|buklet|generator-menyu|god-ploshchadki|kalkulyator-retrita|konstruktor-programmy|lending|lesenka|regiony|tajmlajn)(?![\w-])/
  const englishPrefix = /(?:['"\x60]|https?:\/\/[^/\s]+)\/en(?:[/'"\x60$]|$)/
  const findings = ['app', 'components', 'lib'].flatMap((root) =>
    readdirSync(root, { recursive: true, encoding: 'utf8' }).flatMap((file) => {
      if (!/\.(?:tsx?|md|css|json)$/.test(file) || /\.test\.tsx?$/.test(file)) return []
      const path = join(root, file)
      return readFileSync(path, 'utf8').split('\n').flatMap((line, i) => {
        // This is a persistent storage identifier, not a route.
        if (path === join('lib', 'format-ladder', 'my-map.ts') && line.trim() === "export const MY_MAP_KEY = 'lesenka.my-map.v1'") return []
        return retired.test(line) || englishPrefix.test(line) ? [`${path}:${i + 1}`] : []
      })
    }),
  )
  expect(findings).toEqual([])
  expect(MY_MAP_KEY).toBe('lesenka.my-map.v1')
})

it('the sitemap lists every public page once in both languages', () => {
  const site = 'https://synergify.com'
  const shell = [
    '', 'rules', 'care', 'masters', 'trainers', 'trainers/rsvp', 'trainers/schulte', 'trainers/test',
    'tools', 'tools/guest-form', 'tools/after-form', 'tools/booklet', 'tools/menu', 'tools/venue-year',
    'tools/retreat-calculator', 'tools/program', 'tools/landing', 'tools/format-ladder',
    'tools/regions', 'tools/timeline',
    ...GUIDES.map(({ slug }) => `tools/regions/${slug}`),
    ...writtenSpeedreadingSlugs().map((slug) => `trainers/${slug}`),
    ...(isEideticsLive() ? [
      'trainers/eidetics', 'trainers/eidetics/palace', 'trainers/eidetics/series',
      ...writtenEideticsSlugs().map((slug) => `trainers/eidetics/${slug}`),
    ] : []),
  ].map((name) => {
    const suffix = name ? `${name}/` : ''
    return { en: `${site}/${suffix}`, ru: `${site}/ru/${suffix}` }
  })
  const courses = ['silence', 'retreat', 'one-to-one'].map((name) => ({
    en: `${site}/${name}/en/`, ru: `${site}/${name}/`,
  }))
  const entries = [...shell, ...courses].flatMap(({ en, ru }) =>
    [en, ru].map((url) => ({ url, alternates: { languages: { en, ru, 'x-default': en } } })),
  )
  expect(sitemap().sort((a, b) => a.url.localeCompare(b.url)))
    .toEqual(entries.sort((a, b) => a.url.localeCompare(b.url)))
})
