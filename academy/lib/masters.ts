import roster from '../../LMS/masters.json'
import { getDictionary, type Locale } from './dictionaries'

export function getMasters(locale: Locale) {
  const open = getDictionary(locale).academy.masters.open
  return roster.map(({ name, craft }) => ({
    name: name?.[locale]?.trim() || open,
    craft: craft[locale],
  }))
}
