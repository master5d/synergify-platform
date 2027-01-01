import { expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { VerifyClient, VerifyStatus, verifyDestination } from './verify-client'

const params = new URLSearchParams('locale=en')
vi.mock('next/navigation', () => ({ useRouter: () => ({}), useSearchParams: () => params }))
vi.mock('@/components/nav', () => ({ Nav: () => <nav /> }))
vi.mock('@/lib/course', () => ({ COURSE: { gates: { intake: false } } }))
vi.mock('@/lib/base-path', () => ({ BASE_PATH: '/silence', pagePath: (p: string) => '/silence' + p }))

it('opens the English syllabus in a fresh tab, letting the router add /silence once', () => {
  expect(verifyDestination('en', null, null)).toBe('/en/syllabus/')
  expect(verifyDestination('ru', 'en', null)).toBe('/syllabus/')
  expect(verifyDestination(null, 'en', null)).toBe('/en/syllabus/')
  expect(verifyDestination('other', null, null)).toBe('/syllabus/')
  expect(verifyDestination('en', null, '/silence/en/lesson/')).toBe('/en/lesson/')
})

it('shows English verification, success, error and retry for an English link', () => {
  const loading = renderToStaticMarkup(<VerifyClient />)
  expect(loading).toMatch(/^<div lang="en"><nav>/)
  expect(loading).toContain('Verification')
  expect(loading).toContain('Checking the link')
  expect(renderToStaticMarkup(<VerifyStatus locale="en" status="success" />)).toContain('Signed in')
  const error = renderToStaticMarkup(<VerifyStatus locale="en" status="error" />)
  expect(error).toContain('invalid or has expired')
  expect(error).toContain('Request a new link')
  expect(error).toContain('href="/silence/en/login/"')
  const ru = renderToStaticMarkup(<VerifyStatus locale="ru" status="error" />)
  expect(ru).toContain('Запросить новую')
  expect(ru).toContain('href="/silence/login/"')
})
