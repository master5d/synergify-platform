import type { Metadata } from 'next'
import { AfterFormPage } from '../../../../components/retreat-after-form/after-form-page'

export const metadata: Metadata = {
  title: 'Анкета после ретрита — инструменты академии',
  description: 'Собери анкету обратной связи, загрузи ответы из CSV и проверь, какие отзывы можно опубликовать с согласия гостей.',
}

export default function Page() {
  return <AfterFormPage locale="ru" />
}
