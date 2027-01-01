import { MastersPage } from '../../../components/masters/masters-page'
import { mastersCopy } from '../../../lib/masters-copy'

export const metadata = {
  title: mastersCopy.ru.title,
  description: mastersCopy.ru.lead,
}

export default function Page() {
  return <MastersPage locale="ru" />
}
