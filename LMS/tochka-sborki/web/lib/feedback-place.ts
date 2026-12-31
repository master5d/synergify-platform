// Shared by the form, the Worker and the owner view. Never accept a URL or a filename.
export function isFeedbackPlace(place: unknown): place is string {
  return typeof place === 'string' && place.length <= 160 &&
    /^\d{2}-[a-z0-9_-]+\/[a-z0-9][a-z0-9_-]*#(?:phase-[1-4]|section-[1-9]\d{0,2}|lesson-start)$/.test(place)
}

export function unclearPayload(lesson: string, locale: 'ru' | 'en', fields: Pick<FormData, 'get'>, phase?: number) {
  const unclear = String(fields.get('unclear') ?? '').trim()
  const anchor = phase !== undefined ? `phase-${phase}` : String(fields.get('section') ?? 'lesson-start')
  const place = `${lesson}#${anchor}`
  if (!unclear || !isFeedbackPlace(place)) return null
  return { lesson, locale, unclear, place }
}

export function feedbackHref(place: unknown, locale: unknown): string | null {
  if (!isFeedbackPlace(place)) return null
  const [unit, anchor] = place.split('#')
  return `${locale === 'en' ? '/en' : ''}/lessons/${unit}/#${anchor}`
}

export function phaseStep(hash: string): number | null {
  const match = /^#phase-([1-4])$/.exec(hash)
  return match ? Number(match[1]) - 1 : null
}
