import { shellPath } from './paths'
import { getAcademy, type Locale } from './registry'

export type { Locale }

export const dictionaries = {
  en: {
    academy: {
      fullName: getAcademy().fullName.en,
      nav: { path: 'The path', masters: 'Masters', rules: 'House rules', language: 'Русский' },
      headline: 'You have landed.',
      lead: 'We meet starseeds on arrival. Here you get your bearings, find your pack and begin the work you came to do.',
      join: 'Join the next circle',
      here: 'You are here:',
      address: ['Earth', 'third planet of the Sun', 'Orion Arm', 'Milky Way', 'Local Group of galaxies'],
      today: 'a time of transition',
      path: [
        { title: 'Arrive', text: 'Come to a circle. Say where you are and how it has been. Nobody here will ask you to prove anything.' },
        { title: 'Get your bearings', text: 'Read what earlier arrivals left behind: yoga, astrology, shamanic and energy traditions, sorted and with their sources.' },
        { title: 'Find your pack', text: 'Stay in a room with the people you recognised. That is where you meet between circles.' },
        { title: 'Train your abilities', text: 'Attention, sensing, voice and dreams. Small daily practice, with a master beside you.' },
        { title: 'Take up your mission', text: 'Name the work you came to do, and do it with your pack. AI helps here as a translator and a pair of hands.' },
      ],
      circle: {
        title: 'The next circle',
        text: 'One hour on video, every second week, in English. A master opens the circle, each person speaks once, and then we talk. Listening with your camera off is fine.',
        noDate: 'The date comes by letter.',
        label: 'Where should we send the link?',
        placeholder: 'Your email',
        note: 'We write about the circle and nothing else.',
        sending: 'Sending…',
        sent: 'Check your mail and confirm the address. No letter in five minutes? Look in your spam folder.',
        confirmed: 'You are in. The link to the meeting will come by letter before the circle.',
        error: 'That did not go through. Check the address and try again.',
      },
      open: 'Open today',
      descriptions: {
        'living-practice': 'Eight steps of attention practice, honest about benefit and risk.',
        retreat: 'For those who lead retreats and those who host them.',
        'one-to-one': 'For those who work with people and want to gather a first small group.',
      },
      trainers: { name: 'Trainers', tagline: 'Memory, attention and speed reading. Open without signing in.' },
      moreTools: 'More tools',
      masters: {
        title: 'Masters of the academy',
        text: 'No one stands above the circle. Each master holds one craft and passes it on.',
        open: 'Seat open',
        link: 'Bring your craft',
      },
      rules: [
        { first: 'We explore abilities.', rest: 'We do not promise them. What you find in practice is yours to judge.' },
        { first: 'We do not replace a doctor or a therapist.', rest: 'If you are not safe right now, call your local emergency number first.' },
        { first: 'You can leave at any time.', rest: 'No explanation needed, and nobody will chase you.' },
        { first: 'The courses are free.', rest: 'Nothing is held back for a higher price.' },
      ],
      allRules: 'All house rules',
      footer: {
        links: [
          { label: 'House rules', href: shellPath('en', 'rules') },
          { label: 'Care desk', href: shellPath('en', 'care') },
        ],
      },
    },
  },
  ru: {
    academy: {
      fullName: getAcademy().fullName.ru,
      nav: { path: 'Путь', masters: 'Мастера', rules: 'Правила дома', language: 'English' },
      headline: 'С прибытием на Землю.',
      lead: 'Мы встречаем звёздных странников. Здесь можно осмотреться, найти свою стаю и взяться за дело, ради которого ты здесь.',
      join: 'Прийти на круг',
      here: 'Ты здесь:',
      address: ['Земля', 'третья планета от Солнца', 'рукав Ориона', 'Млечный Путь', 'Местная группа галактик'],
      today: 'время перехода',
      path: [
        { title: 'Прибыть', text: 'Приходи на круг. Скажи, где ты сейчас и как тебе тут. Доказывать ничего не придётся.' },
        { title: 'Осмотреться', text: 'Прочти, что оставили прибывшие раньше: йога, астрология, шаманские и энергетические традиции, разобранные и с источниками.' },
        { title: 'Найти стаю', text: 'Останься в одной комнате с теми, кого узнал. Там вы видитесь между кругами.' },
        { title: 'Тренировать способности', text: 'Внимание, чувствование, голос, сны. Понемногу каждый день, и мастер рядом.' },
        { title: 'Взяться за миссию', text: 'Назови дело, ради которого ты здесь, и делай его со своей стаей. ИИ тут помогает как переводчик и лишняя пара рук.' },
      ],
      circle: {
        title: 'Ближайший круг',
        text: 'Час по видео, раз в две недели, на английском. Мастер открывает круг, каждый говорит по разу, потом общий разговор. Можно просто слушать с выключенной камерой.',
        noDate: 'Дата придёт письмом.',
        label: 'Куда прислать ссылку?',
        placeholder: 'Твой email',
        note: 'Пишем только о круге.',
        sending: 'Отправляем…',
        sent: 'Загляни в почту и подтверди адрес. Письма нет пять минут? Проверь папку «Спам».',
        confirmed: 'Ты в круге. Ссылка на встречу придёт письмом перед началом.',
        error: 'Не отправилось. Проверь адрес и попробуй ещё раз.',
      },
      open: 'Открыто сегодня',
      descriptions: {
        'living-practice': 'Восемь шагов практики внимания, честно про пользу и риск.',
        retreat: 'Для тех, кто ведёт ретриты, и тех, кто их принимает.',
        'one-to-one': 'Для тех, кто работает с людьми и хочет собрать первую малую группу.',
      },
      trainers: { name: 'Тренажёры', tagline: 'Память, внимание, скорочтение. Без входа.' },
      moreTools: 'Другие инструменты',
      masters: {
        title: 'Мастера академии',
        text: 'Над кругом никто не стоит. Каждый мастер держит своё ремесло и передаёт его дальше.',
        open: 'Место свободно',
        link: 'Принести своё ремесло',
      },
      rules: [
        { first: 'Способности мы исследуем, а не обещаем.', rest: 'Что ты найдёшь в практике, решать тебе.' },
        { first: 'Мы не заменяем врача и психотерапевта.', rest: 'Если ты сейчас в опасности, сначала звони в экстренную службу.' },
        { first: 'Уйти можно в любой момент.', rest: 'Объяснять не нужно, догонять не будем.' },
        { first: 'Курсы бесплатны.', rest: 'За доплату ничего не прячем.' },
      ],
      allRules: 'Все правила дома',
      footer: {
        links: [
          { label: 'Правила дома', href: shellPath('ru', 'rules') },
          { label: 'Служба заботы', href: shellPath('ru', 'care') },
          { label: 'Чат «Мастерская Перехода» →', href: 'https://t.me/kundaliniRUs' },
        ],
      },
    },
  },
}

export type AcademyDictionary = typeof dictionaries.en

export function getDictionary(locale: Locale): AcademyDictionary {
  return dictionaries[locale]
}
