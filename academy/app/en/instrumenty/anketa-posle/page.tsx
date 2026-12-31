import type { Metadata } from 'next'
import { AfterFormPage } from '../../../../components/retreat-after-form/after-form-page'

export const metadata: Metadata = {
  title: 'Post-retreat form — academy tools',
  description: 'Build a feedback form, import responses from CSV and check which reviews guests have agreed to publish.',
}

export default function Page() {
  return <AfterFormPage locale="en" />
}
