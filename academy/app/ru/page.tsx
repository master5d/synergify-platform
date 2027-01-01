import { AcademyPage } from '../../components/academy-page'
import { getDictionary } from '../../lib/dictionaries'

const t = getDictionary('ru').academy

export const metadata = {
  title: t.fullName,
  description: t.lead,
  alternates: { languages: { en: '/', ru: '/ru/', 'x-default': '/' } },
}

export default function Page() {
  return <AcademyPage locale="ru" />
}
