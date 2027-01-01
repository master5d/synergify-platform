import { COURSE } from '@/lib/course'
import type { Locale } from '@/lib/intake/types'
import { SheetSection } from './sheet-section'

const examples = [
  {
    ru: 'Найди письма без ответа о летней смене и подготовь для каждого черновик с датами и списком вещей.',
    en: 'Find unanswered emails about summer camp and draft a reply to each with the dates and a packing list.',
  },
  {
    ru: 'Из переписки жильцов возьми согласованное время встречи во дворе и добавь её в календарь.',
    en: 'Look through the neighbours’ messages for the agreed meeting time in the courtyard and add it to the calendar.',
  },
  {
    ru: 'По записи созвона волонтёров перечисли решения, ответственных и сроки. Отдельно отметь, кто ещё не выбрал смену.',
    en: 'Review the volunteer call recording. List decisions, owners and deadlines, then flag anyone who still needs a shift.',
  },
  {
    ru: 'Преврати голосовое сообщение из мастерской в заметку о ремонте велосипеда. Выдели цену и дату выдачи.',
    en: 'Turn the bike shop’s voice message into a repair note. Highlight the price and pickup date.',
  },
  {
    ru: 'Заполни таблицу заказов пекарни. Если заказ дешевле тысячи рублей, прибавь сто рублей за доставку.',
    en: 'Fill in the bakery order spreadsheet. If an order is under a thousand rubles, add a hundred rubles for delivery.',
  },
  {
    ru: 'Составь краткую справку перед встречей с арендодателем. Выпиши из договора размер залога и условия возврата.',
    en: 'Prepare a brief before the meeting with the landlord. Pull the deposit amount and refund terms from the lease.',
  },
  {
    ru: 'Сравни интервью с посетителями музея. Подкрепи каждое замечание о навигации точной цитатой с отметкой времени.',
    en: 'Compare museum visitor interviews. Back up each comment about finding the way with a direct quote and a timestamp.',
  },
  {
    ru: 'Разнеси чеки по статьям расходов. Выбирай категорию сам только при уверенности выше 90 %. При 90 % и ниже покажи чек и варианты. В спорных случаях решает человек.',
    en: 'Sort receipts by expense category. Assign a category only when confidence is above 90%. At 90% or below, show the receipt and the options. A person decides which category fits.',
  },
]

export function TaskGallery({ locale }: { locale: Locale }) {
  const courseKey: string = COURSE.progressKey
  if (courseKey !== 'tochka-sborki') return null

  return (
    <SheetSection title={locale === 'ru' ? 'Что можно поручить агенту?' : 'What can I ask an agent to do?'}>
      <ul role="list" style={{ margin: 0, padding: 0, listStyle: 'none', color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.55 }}>
        {examples.map(example => (
          <li key={example.en} style={{ marginBottom: '0.6rem', background: 'var(--bg-secondary)', padding: '0.75rem', borderRadius: 8 }}>
            {example[locale]}
          </li>
        ))}
      </ul>
    </SheetSection>
  )
}
