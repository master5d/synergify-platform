'use client'

import { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { BASE_PATH, pagePath } from '@/lib/base-path'
import { Nav } from '@/components/nav'
import type { Locale } from '@/lib/dictionaries'
import { COURSE } from '@/lib/course'

/** router сам добавляет basePath: сохранённый полный путь (/silence/…) без префикса, иначе /silence/silence/…. */
function stripBase(path: string): string {
  return BASE_PATH && path.startsWith(BASE_PATH) ? path.slice(BASE_PATH.length) || '/' : path
}

type Status = 'loading' | 'success' | 'error'

export function verifyDestination(locale: string | null, savedLocale: string | null, savedRedirect: string | null) {
  if (savedRedirect) return stripBase(savedRedirect)
  const language = locale === 'en' || locale === 'ru' ? locale : savedLocale
  const base = language === 'en' ? '/en' : ''
  return COURSE.gates.intake ? `${base}/quest-intake/` : `${base}/syllabus/`
}

export function VerifyClient() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const requested = searchParams.get('locale')
  const locale = requested === 'en' ? 'en' : 'ru'
  const [status, setStatus] = useState<Status>('loading')

  useEffect(() => {
    const token = searchParams.get('token')
    if (!token) { setStatus('error'); return }

    fetch('/api/auth/verify', {
      method: 'POST',
      credentials: 'include',
      signal: AbortSignal.timeout(15_000),
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token }),
    })
      .then(r => {
        if (r.ok) {
          setStatus('success')
          const savedRedirect = sessionStorage.getItem('login_redirect')
          const savedLocale = sessionStorage.getItem('login_locale')
          sessionStorage.removeItem('login_redirect')
          sessionStorage.removeItem('login_locale')
          const destination = verifyDestination(requested, savedLocale, savedRedirect)
          setTimeout(() => router.replace(destination), 800)
        } else {
          setStatus('error')
        }
      })
      .catch(() => setStatus('error'))
  }, [searchParams, router, requested])

  return (
    <div lang={locale}>
      <Nav locale={locale} />
      <main style={{ maxWidth: '480px', margin: '0 auto', padding: '6rem 2rem' }}>
        <div style={{
          fontFamily: 'var(--font-mono)',
          fontSize: 'var(--text-xs)',
          color: 'var(--text-accent)',
          textTransform: 'uppercase',
          letterSpacing: '0.12em',
          marginBottom: '2rem',
        }}>
          ⬡ {locale === 'en' ? 'Verification' : 'Верификация'}
        </div>
        <VerifyStatus locale={locale} status={status} />
      </main>
    </div>
  )
}

export function VerifyStatus({ locale, status }: { locale: Locale; status: Status }) {
  const en = locale === 'en'
  const style = { fontFamily: 'var(--font-mono)' }
  if (status === 'loading') return (
    <p style={{ ...style, color: 'var(--text-secondary)' }}>
      {en ? 'Checking the link…' : 'Проверяем ссылку...'}
    </p>
  )
  if (status === 'success') return (
    <p style={{ ...style, color: 'var(--text-accent)' }}>
      {en ? '✓ Signed in. Redirecting…' : '✓ Вход выполнен. Перенаправляем...'}
    </p>
  )
  return (
    <p style={{ ...style, color: 'var(--crit)' }}>
      {en ? 'The link is invalid or has expired.' : 'Ссылка недействительна или истекла.'}{' '}
      <a href={pagePath(en ? '/en/login/' : '/login/')} style={{ color: 'var(--text-accent)' }}>
        {en ? 'Request a new link →' : 'Запросить новую →'}
      </a>
    </p>
  )
}
