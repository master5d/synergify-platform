'use client'

import { useEffect, useState } from 'react'
import { circleDate, circleStartsAt, nextCircle } from '../../lib/circle'
import { getDictionary, type Locale } from '../../lib/dictionaries'

// Start with the same undated markup on the server and during hydration.
function useVisitorTime(deadline?: number | null) {
  const [now, setNow] = useState<number | null>(null)
  useEffect(() => {
    let timer: number
    function refresh() {
      window.clearTimeout(timer)
      const time = Date.now()
      setNow(time)
      const midnight = new Date(time).setHours(24, 0, 0, 0)
      const wake = deadline && deadline > time ? Math.min(deadline, midnight) : midnight
      timer = window.setTimeout(refresh, wake - time)
    }
    refresh()
    window.addEventListener('pageshow', refresh)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('pageshow', refresh)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [deadline])
  return now
}

export function Today({ locale }: { locale: Locale }) {
  const now = useVisitorTime()
  if (now === null) return null
  const date = new Intl.DateTimeFormat(locale, { dateStyle: 'long' }).format(now)
  return <>{date}, {getDictionary(locale).academy.today}</>
}

export function CircleDate({ locale }: { locale: Locale }) {
  const now = useVisitorTime(circleStartsAt(nextCircle))
  return now === null ? getDictionary(locale).academy.circle.noDate : circleDate(nextCircle, locale, now)
}
