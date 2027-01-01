import { shellPath } from './paths'
import { courseUrl, getAcademy, getCourses } from './registry'
import type { Locale } from './registry'

export type { Locale }

export interface AcademyDictionary {
  academy: {
    eyebrow: string
    /** Полное имя академии — дисплей; акроним не выделяем нигде (решение владельца 2026-08-07) */
    fullName: string
    /** Короткое имя академии */
    subline: string
    positioning: string[]
    /** Верхняя навигация домашней страницы (дизайн «weave») */
    nav: { manifest: string; inside: string; courses: string; faq: string; cta: string }
    manifestLabel: string
    /** Врезка-цитата рядом с манифестом */
    manifestPull: string
    /** Надлейблы карточек курсов */
    courseEyebrows: { entry: string; practice: string; trainers: string }
    gate: string
    gateCta: string
    inside: {
      label: string
      heading: string
      inLabel: string
      outLabel: string
      items: string[]
      excluded: string[]
    }
    footer: {
      tagline: string
      linksLabel: string
      links: { label: string; href: string }[]
      rights: string
    }
    forWhoLabel: string
    forWho: { title: string; body: string }[]
    coursesLabel: string
    comingSoon: string
    practiceCard: { name: string; tagline: string; href: string }
    trainersCard: { name: string; tagline: string }
    charterSectionLabel: string
    charterBridge: string
    charterLabel: string
    /** Слой сообщества (intake LMS#13): чат академии в Telegram. url '' — раздела нет. */
    community: { label: string; body: string; linkLabel: string; url: string }
    founderLabel: string
    founderName: string
    founderBody: string[]
    founderLink: string
    faqLabel: string
    faq: { q: string; a: string }[]
    metaTitle: string
    metaDescription: string
  }
}

export const dictionaries: Record<Locale, AcademyDictionary> = {
  ru: {
    academy: {
      eyebrow: 'академия',
      fullName: getAcademy().fullName.ru,
      subline: 'академия',
      positioning: [
        'Мы строим академию, которую сами искали много лет — и, не находя, называли по-разному: гильдия, тёплое пространство, синергема. Семь лет одна и та же мысль искала имя: людям не хватает не знаний, а живых связей, в которых знание становится силой.',
        'Синергема — наше слово для такой связи: syn + ergon + ema, плод совместной работы. Мы устроены как кристалл: чем больше отражений с другими, тем больше правды о себе. Поэтому здесь не учатся в одиночку — здесь собираются.',
        'Синергема ткётся, а не строится: каждый вплетает свою нить, но узор больше любой из них. Мы делаем свой шаг — и даём узору дозреть; здесь не тянут силой то, что сходится само.',
        'Любой может начать с любого курса академии, без входа в аккаунт.',
        'Внутри — работа: практики внимания и состояний, групповые ритуалы инсайта, ремесло совместного мышления — с ИИ и без него. Способности здесь куются, а не изучаются. Мы не обещаем сверхспособностей и не продаём тайну. Каждый третий хотя бы раз переживал опыт, который некуда было отнести, — сюда можно.',
        'Академия удалась, когда перестала быть нужной: мы растим самостоятельных, не адептов.',
      ],
      nav: { manifest: 'манифест', inside: 'что внутри', courses: 'курсы', faq: 'вопросы', cta: 'Точка Сборки →' },
      manifestLabel: 'манифест',
      manifestPull: 'Синергема ткётся, а не строится',
      courseEyebrows: { entry: 'открытый курс', practice: 'восемь шагов', trainers: 'открыто всем' },
      gate: 'Курсы академии открыты всем.',
      gateCta: 'Отдельный курс «Точка Сборки» →',
      inside: {
        label: 'что внутри',
        heading: 'Способности куются, а не изучаются',
        inLabel: 'внутри',
        outLabel: 'этого здесь нет',
        items: [
          'практики внимания и состояний',
          'групповые ритуалы инсайта',
          'ремесло совместного мышления — с ИИ и без него',
          'передача ремесла в кругу',
        ],
        excluded: [
          'обещаний результата',
          'замены психотерапии',
          'сверхспособностей и «уровней»',
          'секретных техник за доплату',
        ],
      },
      footer: {
        tagline: 'Академия открыта всем.',
        linksLabel: 'Разделы',
        links: [
          ...getCourses('ru').map((course) => ({ label: course.name, href: course.url })),
          { label: 'Тренажёры', href: shellPath('ru', 'trainers') },
          { label: 'Инструменты', href: shellPath('ru', 'tools') },
          { label: 'Правила дома', href: shellPath('ru', 'rules') },
          { label: 'Служба заботы', href: shellPath('ru', 'care') },
          { label: 'mamaev.coach', href: 'https://mamaev.coach' },
        ],
        rights: '© 2026 · Synergify n-Labs',
      },
      forWhoLabel: 'для кого',
      forWho: [
        {
          title: 'Хочет практиковать регулярно',
          body: 'Здесь можно практиковать вместе с другими.',
        },
        {
          title: 'Ищет живой круг, а не запись',
          body: 'Курсов и записей вокруг достаточно. Не хватает людей, рядом с которыми думается яснее. Здесь собираются ради связи, а не контента.',
        },
        {
          title: 'Несёт своё ремесло и хочет передавать',
          body: 'Есть чем делиться — и хочется делать это не со сцены, а в кругу, где ученик со временем становится соавтором.',
        },
        {
          title: 'Живёт с опытом, которому не нашлось места',
          body: 'Пережил то, что некуда было отнести. Здесь такому опыту не ставят диагноз и не строят вокруг него культ — с ним работают.',
        },
      ],
      coursesLabel: 'Курсы',
      comingSoon: 'скоро',
      practiceCard: {
        name: 'Тишина, в которой слышно',
        tagline: 'восемь шагов практики внимания: честно про пользу и риск, с собеседником между сессиями',
        href: courseUrl('living-practice', 'ru'),
      },
      trainersCard: {
        name: 'Тренажёры',
        tagline: 'Скорочтение: ритм, периферийное зрение, честный замер скорости. Открыто всем, без входа.',
      },
      charterSectionLabel: 'правила дома',
      charterBridge: 'У дома есть правила — не устав, а то, чем мы отвечаем за это пространство: никакой изоляции, никакой зависимости от академии, уйти можно молча.',
      charterLabel: 'Правила дома — чем мы отвечаем →',
      community: {
        label: 'сообщество',
        body: 'Ученики и мастера академии встречаются в Telegram-чате «Мастерская Перехода»: вопросы, круги практики, записи живых встреч. Вход — по ссылке и когда захочется; академия туда твоих данных не передаёт.',
        linkLabel: 'Чат «Мастерская Перехода» →',
        url: 'https://t.me/kundaliniRUs',
      },
      founderLabel: 'основатель',
      founderName: 'Александр Мамаев',
      founderBody: [
        'Строит академию, которую сам искал много лет — и, не найдя, начал собирать.',
        'Всё, чему здесь учат, сначала прожито самим.',
      ],
      founderLink: 'mamaev.coach →',
      faqLabel: 'вопросы',
      faq: [
        {
          q: 'Нужен ли аккаунт, чтобы читать курсы?',
          a: 'Курсы открыты без аккаунта. Можно войти, чтобы сохранять прогресс в аккаунте.',
        },
        {
          q: 'Сколько это стоит?',
          a: 'Курсы бесплатны. За доплату ничего не прячем.',
        },
        {
          q: 'Это религия или секта?',
          a: 'Нет. Смотри правила дома: никакой изоляции, никакой зависимости от академии или наставника, уйти можно в любой момент — молча и без объяснений.',
        },
        {
          q: 'Нужен ли опыт медитации?',
          a: 'Нет. Нужна готовность работать с вниманием и честность к собственному опыту. Остальному учимся вместе.',
        },
        {
          q: 'Что такое синергема?',
          a: 'Наше слово для живой связи: syn + ergon + ema — плод совместной работы. То, что рождается между людьми, когда они думают и практикуют вместе, и что больше любого из них.',
        },
      ],
      metaTitle: getAcademy().fullName.ru,
      metaDescription: 'Открытые курсы, тренажёры и инструменты академии.',
    },
  },
  en: {
    academy: {
      eyebrow: 'academy',
      fullName: getAcademy().fullName.en,
      subline: 'the academy',
      positioning: [
        'We are building the academy we spent years looking for — and, never finding it, kept naming differently: a guild, a warm space, a synergema. For seven years one thought kept searching for its name: what people lack is not knowledge, but living connections in which knowledge becomes strength.',
        'Synergema is our word for such a connection: syn + ergon + ema — the fruit of working together. We are built like a crystal: the more reflections we share with others, the more truth we see about ourselves. So no one studies here alone — here, we assemble.',
        'A synergema is woven, not built: each of us weaves in a thread, yet the pattern is larger than any single one. We take our step — and let the pattern ripen; no one here forces what comes together on its own.',
        'Anyone can start with any academy course, without signing in.',
        'Inside is work: practices of attention and state, group insight rituals, the craft of thinking together — with AI and without it. Powers here are forged rather than studied. We promise no superpowers and sell no secrets. One person in three has lived through an experience they had nowhere to bring — here, you can bring it.',
        'The academy has succeeded when it is no longer needed: we raise the independent, not adepts.',
      ],
      nav: { manifest: 'manifesto', inside: 'what is inside', courses: 'courses', faq: 'questions', cta: 'Tochka Sborki →' },
      manifestLabel: 'manifesto',
      manifestPull: 'A synergema is woven, not built',
      courseEyebrows: { entry: 'open course', practice: 'eight steps', trainers: 'open to all' },
      gate: 'Academy courses are open to everyone.',
      gateCta: 'Tochka Sborki, a separate course →',
      inside: {
        label: 'what is inside',
        heading: 'Powers are forged, not studied',
        inLabel: 'inside',
        outLabel: 'not here',
        items: [
          'practices of attention and state',
          'group insight rituals',
          'the craft of thinking together — with AI and without it',
          'passing the craft on, in a circle',
        ],
        excluded: [
          'promises of results',
          'a substitute for psychotherapy',
          'superpowers and “levels”',
          'secret techniques at extra cost',
        ],
      },
      footer: {
        tagline: 'The academy is open to everyone.',
        linksLabel: 'Explore',
        links: [
          ...getCourses('en').map((course) => ({ label: course.name, href: course.url })),
          { label: 'Trainers', href: shellPath('en', 'trainers') },
          { label: 'Tools', href: shellPath('en', 'tools') },
          { label: 'House rules', href: shellPath('en', 'rules') },
          { label: 'Care desk', href: shellPath('en', 'care') },
          { label: 'mamaev.coach', href: 'https://mamaev.coach' },
        ],
        rights: '© 2026 · Synergify n-Labs',
      },
      forWhoLabel: 'for whom',
      forWho: [
        {
          title: 'Wants to practise regularly',
          body: 'Here you can practise with others.',
        },
        {
          title: 'Looking for a living circle, not a recording',
          body: 'There are plenty of courses and recordings around. What is missing is people you think more clearly next to. Here we gather for connection, not content.',
        },
        {
          title: 'Carries a craft and wants to pass it on',
          body: 'You have something to share — and want to do it not from a stage, but in a circle where a student becomes, in time, a co-author.',
        },
        {
          title: 'Lives with an experience that had no place to go',
          body: 'You have been through something there was nowhere to bring. Here such experience is neither diagnosed nor turned into a cult — it is worked with.',
        },
      ],
      coursesLabel: 'Courses',
      comingSoon: 'coming soon',
      practiceCard: {
        name: 'The Silence Where You Can Hear',
        tagline: 'eight steps of attention practice: honest about benefit and risk, with a companion between sessions',
        href: courseUrl('living-practice', 'en'),
      },
      trainersCard: {
        name: 'Trainers',
        tagline: 'Speed reading: rhythm, side vision, an honest speed measure. Open to everyone, no admission needed.',
      },
      charterSectionLabel: 'house rules',
      charterBridge: 'This house has rules — not a statute, but what we answer for in this space: no isolation, no dependence on the academy, and you may leave in silence.',
      charterLabel: 'House rules — what we answer for →',
      community: {
        label: 'community',
        body: 'Learners and masters of the academy meet in the Telegram chat "Мастерская Перехода": questions, practice circles, recordings of live sessions. Join by the link, whenever you like; the academy passes none of your data there.',
        linkLabel: 'The "Мастерская Перехода" chat →',
        url: 'https://t.me/kundaliniRUs',
      },
      founderLabel: 'founder',
      founderName: 'Alexander Mamaev',
      founderBody: [
        'Building the academy he spent years looking for — and, never finding it, began to assemble.',
        'Everything taught here was lived through first.',
      ],
      founderLink: 'mamaev.coach →',
      faqLabel: 'questions',
      faq: [
        {
          q: 'Do I need an account to read the courses?',
          a: 'The courses are open without an account. You can sign in to save progress to your account.',
        },
        {
          q: 'How much does it cost?',
          a: 'The courses are free. Nothing is held back for a higher price.',
        },
        {
          q: 'Is this a religion or a cult?',
          a: 'No. See the house rules: no isolation, no dependence on the academy or a teacher, and you may leave at any moment — in silence, with no explanations owed.',
        },
        {
          q: 'Do I need meditation experience?',
          a: 'No. What you need is a willingness to work with attention and honesty toward your own experience. The rest we learn together.',
        },
        {
          q: 'What is a synergema?',
          a: 'Our word for a living connection: syn + ergon + ema — the fruit of working together. What arises between people who think and practise together, and what is larger than any one of them.',
        },
      ],
      metaTitle: getAcademy().fullName.en,
      metaDescription: 'Open courses, trainers and tools from the academy.',
    },
  },
}

export function getDictionary(locale: Locale): AcademyDictionary {
  return dictionaries[locale]
}
