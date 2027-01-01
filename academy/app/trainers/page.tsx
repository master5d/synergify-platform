import type { Metadata } from 'next'
import { TrainersPage } from '../../components/speedreading/trainers-page'

export const metadata: Metadata = {
  title: 'Speed Reading — academy trainers',
  description: 'Speed-reading trainers: RSVP reader, Schulte tables, a speed test with comprehension check. Lessons teach the honest method, no promises.',
}

export default function Page() {
  return <TrainersPage locale="en" />
}
