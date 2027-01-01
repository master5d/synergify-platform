'use client'

import { usePathname } from 'next/navigation'
import { RUSSIAN_PREFIX } from '../lib/paths'
import { AcademyHeader } from './academy-header'

export function InnerShellHeader({ paths }: { paths: readonly string[] }) {
  const pathname = usePathname()
  const current = pathname.endsWith('/') ? pathname : `${pathname}/`
  if (!paths.includes(current)) return null

  const russian = pathname === RUSSIAN_PREFIX || pathname.startsWith(`${RUSSIAN_PREFIX}/`)
  return <AcademyHeader locale={russian ? 'ru' : 'en'} path={current} />
}
