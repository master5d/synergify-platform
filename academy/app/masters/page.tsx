import { MastersPage } from '../../components/masters/masters-page'
import { mastersCopy } from '../../lib/masters-copy'

export const metadata = {
  title: mastersCopy.en.title,
  description: mastersCopy.en.lead,
}

export default function Page() {
  return <MastersPage locale="en" />
}
