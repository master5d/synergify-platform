# synergify-platform (lms-engine) — PRD (продуктовая спецификация)

**Статус:** Границы продукта и проектные петли утверждены 2026-12-25; изменения академии утверждены 2027-01-01. Вопросы §8 остаются открытыми.
**Автор:** агент (Claude Code) по README, `AGENTS.md`, `docs/`, спекам `docs/superpowers/` и коду, 2026-12-16.

**Как читать пометки.** Каждое утверждение помечено:

- **[код]** — есть в коде, рядом путь;
- **[спек]** — записано в спеке (решение владельца или согласованный дизайн), рядом путь;
- **[док]** — записано в `README.md`, `AGENTS.md`, `docs/README-internal.md`, `docs/features.md` или `BACKLOG.md`;
- **[агент]** — предложение агента, ждёт решения владельца.

Пути — от корня репо; короткие пути `lib/…`, `components/…`, `packs/…` и `scripts/gen-lesson-views.ts`,
`scripts/select-pack.mjs` — внутри движка `LMS/tochka-sborki/web/`. Отдельного продуктового PRD в репо не было: ближайшее к нему — спека экстракции
`docs/superpowers/specs/2026-08-06-synergify-platform-extraction-design.md` (одобрена владельцем 2026-08-06) и журнал
PRD-intake раундов `docs/superpowers/research/2026-09-14-lms-prd-intake.md` (серия кандидатов `LMS#1–#38`, синтезы
раундов). Этот документ опирается на них, но их не заменяет. Каталог `docs/superpowers/` в git и публикуется вместе
с репо.

## 1. Проблема и зачем

- Платформе нужен один движок на несколько курсов: до экстракции LMS жил внутри личного сайта автора, и каждый новый
  курс означал бы копию приложения. Решение — «модель C: движок-апп + course-pack», курс = данные без кода движка.
  [спек: `docs/superpowers/specs/2026-08-06-synergify-platform-extraction-design.md` §Архитектура]
- Формулировка продукта: «Multi-course LMS engine, course packs, platform API, and storefronts for the Synergify
  learning platform — one monorepo, one deploy.» [док: `README.md`]
- Апгрейд движка должен пересобирать и проверять все курсы разом: CI собирает матрицу pack'ов с кросс-проверкой,
  что ни один pack не несёт чужой бренд. [код: `.github/workflows/deploy.yml`; док: `README.md` §CI]
- Флагманский курс «Точка Сборки» — открытый курс по agentic AI, agent-agnostic, RU + EN, 10 модулей (ядро 00–08 +
  опциональный 09). [док: `AGENTS.md` §Проект]
- Ученик, у которого режется доступ к основному домену, должен дойти до курса: отсюда зеркало на GitHub Pages и модуль
  про работу «за файрволом». [спек: `docs/superpowers/specs/2026-10-11-ts-gitbook-mirror-design.md`; док: `AGENTS.md` §Проект]

## 2. Пользователи и их задачи

| Кто | Основание | Задачи |
|---|---|---|
| Только что прибывший звёздный странник | первый пользователь академии [спек: `docs/superpowers/specs/2027-01-01-academy-home-design.md` §11] | осмотреться, найти свою стаю и прийти на живой круг; курсы и тренажёры открыты [спек: `docs/superpowers/specs/2027-01-01-academy-home-design.md` §5] |
| Гостевой мастер | второй пользователь академии; может вести целый курс, владелец мерджит после зелёных проверок [спек: `docs/superpowers/specs/2027-01-01-academy-home-design.md` §11] | узнать условия, написать академии, создать и вести свой курс [спек: `docs/superpowers/specs/2027-01-01-academy-home-design.md` §5.3] |
| Ученик курса «Точка Сборки» | блок «Для кого» — стадии пути: читает / понимает зачем, но не знает как / упёрся в доступ / строит и ищет равных [док: `AGENTS.md` §Шапка курса] | пройти модули RU или EN, самопроверки, анкета и RPG-слой, сертификат, учиться со своим ИИ-агентом [код: `LMS/tochka-sborki/web/lib/`] |
| Ученик курсов академии | в `LMS/registry.json` четыре курса со статусом `live`: «Точка Сборки», «Тишина, в которой слышно», «Ретрит с двух сторон», «Один на один и дальше» [код: `LMS/registry.json`] | практика внимания; ведущий и площадка ретрита; практик 1:1 на пути к мини-группе (по tagline курсов) [код: `LMS/registry.json`] |
| Выпускник («синергема») | слой `/alumni`: подбор по намерению, ИГИ-ритуал, групповой ментор, стадии роста [док: `docs/features.md`] | найти равных и собрать группу; дальше — автономно, без зависимости от автора [док: `docs/features.md`] |
| Автор курса — владелец | авторинг sovereign: движок детерминирован, прозу пишет агент автора [док: `docs/README-internal.md` §Авторинг] | создать курс или модуль: outline → scaffold → research/draft/review CLI → pack → registry [код: `LMS/tochka-sborki/web/lib/authoring/`; док: `LMS/_template/AUTHORING.md`] |
| Владелец как оператор | owner-only поверхности воркера [код: `workers/src/handlers/leads.ts`, `stats.ts`, `check-reviews.ts`, `care.ts`] | лиды и CSV, агрегатная статистика, сводка ошибок самопроверок к живой встрече, служба заботы, спрос на контент [док: `README.md`; `AGENTS.md` §Backend] |

Порядок пользователей академии определён; модель денег платформы остаётся вопросом § 8. [спек: `docs/superpowers/specs/2027-01-01-academy-home-design.md` §11]

## 3. Цели / не-цели / анти-цели

### Цели

1. Один движок — много курсов: курс объявляет разметку урока, слои движка (`features.*`) и двери (`gates.*`), ядро
   гейтит поверхности по флагам, а не по имени pack'а. [код: `LMS/tochka-sborki/web/lib/pack.ts`, `lib/course-features.test.ts`; док: `docs/README-internal.md` §Устройство]
2. `LMS/registry.json` — единственный источник identity курсов; его читают движок, академия и витрина.
   [код: `LMS/tochka-sborki/web/lib/academy/registry.ts`; док: `AGENTS.md` §Инварианты]
3. Учебная связка: у каждой цели модуля есть самопроверка, у самопроверки — цель, RU = EN.
   [спек: `docs/superpowers/specs/2026-09-14-learning-alignment-design.md`; код: `lib/content/alignment.test.ts`]
4. Несколько представлений урока (конспект / карточки / карта) из одного источника, детерминированно.
   [спек: `docs/superpowers/specs/2026-09-28-lesson-views.md`; код: `scripts/gen-lesson-views.ts`, `lib/lesson-views/`]
5. Доступность курса при плохой сети и блокировках: lite-mode, PWA, зеркало, a11y-база.
   [код: `lib/lite-pref.ts`, `lib/pwa.ts`, `lib/mirror.ts`, `lib/a11y/`]
6. Один platform-API на все курсы и домены: auth, progress, admission, feedback, CRM, Telegram, checkout, email-цепочки,
   служба заботы, сертификаты. [код: `workers/src/index.ts`; док: `README.md`]
7. Три витрины одного текста «Точки Сборки»: сайт, зеркало, база знаний в Notion (синхронизация односторонняя).
   [спек: `docs/superpowers/specs/2026-11-01-notion-kb-design.md`; код: `LMS/tochka-sborki/web/lib/notion-kb/`]
8. Живой круг — основа академии; посетитель может записаться на ближайшую встречу. [спек: `docs/superpowers/specs/2027-01-01-academy-home-design.md` §3, §10]

### Не-цели (сознательно вне объёма)

- Мультитенантный SaaS с логинами авторов. [спек: extraction §Не в скоупе]
- RPG-слой как обязательный: только там, где pack его включает. [спек: extraction §Не в скоупе]
- Живые LLM-вызовы в авторинге и prompt-emitter'ах: ноль LLM-клиентов, ключей и зависимостей, прозу пишет агент автора.
  [док: `AGENTS.md` §Инварианты; код: `lib/authoring/`, `scripts/*-prompt.mjs`]
- Магазин в LMS: страницы магазина уехали на личный сайт автора, здесь остался только product-checkout API.
  [док: `AGENTS.md` §Backend, Stripe checkout]

### Анти-цели (платформа никогда не делает)

- Платный доступ к курсам: «курсы всегда БЕСПЛАТНЫ — checkout только для support/tips + digital goods».
  [док: `AGENTS.md` §Stripe checkout; код: `workers/src/lib/checkout.ts`]
- Формулировки «нонпрофит / tax-deductible»: нон-профит не зарегистрирован. [док: `AGENTS.md` §Stripe checkout]
- Hustle-копи (доход, дефицит, аватар-воронка): исполняемый линт `lintDehustle` на прозе и витрине.
  [код: `lib/authoring/dehustle.ts`]
- Выдуманные метрики в витрине: копи результатов качественная, без vanity-чисел, под тестом.
  [док: `docs/features.md` §Лендинг-витрина]
- Приёмы давления и мифические обещания: в курсе речи запрещено «заставить аудиторию», в скорочтении — обещать 1000+ wpm.
  [док: `docs/features.md` §Speech, §Скорочтение; код: `lib/speech/lessons.test.ts`, `academy/lib/speedreading/lessons.test.ts`]
- Прямой доступ к моделям с эджа и сырые имена провайдеров: LLM только через `llm-service` и pool-алиасы, тест запрещает
  сырые имена. [док: `README.md`; код: `llm-service/src/gateway.ts`]
- Зависимость выпускника от автора: финиш стадий роста — автономность. [док: `docs/features.md` §acceleration]
- Обмен «оставь email» за открытую страницу `/try`. [док: `AGENTS.md` §Шапка курса]

## 4. Функциональные требования

| # | Требование | Статус |
|---|---|---|
| F1 | Сборка сайта активного pack'а: `COURSE_PACK` → `packs/_active` → alias `@pack` | [код: `scripts/select-pack.mjs`, `lib/pack.ts`] |
| F2 | Контракт pack'а: `course.config`, `dictionaries`, `materials`, `manifest`, `skins*`, `course/*`, `content/{ru,en}` с `_meta.json` (`layout: phases \| prose`) | [док: `docs/README-internal.md`; код: `LMS/tochka-sborki/web/packs/`] |
| F3 | Граница движок ↔ pack и изоляция бренда под тестами | [код: `lib/boundary.test.ts`, `lib/pack-resolution.test.ts`, `lib/public-ownership.test.ts`] |
| F4 | Курс в подпути школы (`COURSE_BASE_PATH`) и склейка экспорта курса в оболочку академии | [код: `lib/base-path.ts`, корневой `scripts/merge-course.mjs`] |
| F5 | Вход: magic-link, Telegram (Mini App), Google OAuth — один `session` JWT-cookie, одна сессия на школьных хостах | [код: `workers/src/handlers/auth.ts`, `oauth.ts`, `workers/src/lib/session-cookie.ts`] |
| F6 | Прогресс уроков в D1; прежние admission и выдача по прохождению ядра сохраняются, но для доступа в академию не требуются | [код: `workers/src/handlers/progress.ts`, `academy.ts`; спек: `docs/superpowers/specs/2027-01-01-academy-home-design.md` §5.4] |
| F7 | Анкета (intake) → профиль; RPG-слой: квест-лог, карта мира, скины, Cognitive Shards, Daily Quests, Dungeons | [код: `lib/intake/`, `lib/rpg/`, `lib/cs/`, `lib/quests/`, `lib/dungeon/`] |
| F8 | Учиться с ИИ: промпт и deep-link во внешний ИИ ученика без ключей; компаньон объявляется pack'ом | [код: `lib/learn-prompt.ts`; док: `docs/README-internal.md` §Контракт pack'а] |
| F9 | Самопроверки `<SelfCheck>` и интервальное повторение; агрегатная сводка ошибок для владельца | [код: `lib/self-check.ts`, `lib/spaced-review.ts`, `workers/src/handlers/check-reviews.ts`] |
| F10 | Представления урока (конспект / карточки / карта), пересказ конспекта оффлайн через гейтвей | [код: `scripts/gen-lesson-views.ts`, `lib/lesson-views/`] |
| F11 | Сертификат и публичная проверка сертификата | [код: `lib/course/certificate.ts`, `workers/src/handlers/certificate.ts`] |
| F12 | Слой выпускников `/alumni`: подбор по намерению, ИГИ, групповой ментор, стадии роста | [код: `lib/synergem*.ts`, `lib/igi.ts`, `workers/src/handlers/alumni.ts`] |
| F13 | Telegram-бот курса: `/start`, `/continue`, `/stop`, `/ask`, `/support`; ежедневный nudge по cron | [код: `workers/src/handlers/nudge-cron.ts`; док: `AGENTS.md` §Telegram] |
| F14 | Email: welcome, учебные цепочки через Listmonk tx, отписка one-click | [код: `workers/src/handlers/email-chain-cron.ts`, `email-unsubscribe.ts`, `workers/email-templates/`] |
| F15 | CRM: лид в D1 `users` → подписчик Listmonk; owner-витрина `/admin/leads` + CSV + агрегатная статистика | [код: `workers/src/handlers/leads.ts`, `stats.ts`] |
| F16 | Служба заботы `/api/care` | [код: `workers/src/handlers/care.ts`; док: `BACKLOG.md` §Служба заботы] |
| F17 | Checkout Stripe: support/PWYW ($1–$1000) и digital goods (каталог пуст — фича тёмная) + webhook с идемпотентностью | [код: `workers/src/handlers/checkout.ts`, `stripe-webhook.ts`, `workers/src/lib/products.ts`] |
| F18 | LLM-операции воркера (проза листа, скин, спрос, бриф, пример из интереса, русло задачи) — только через `llm-service`; отказ → шаблонная проза | [код: `llm-service/src/`, `workers/src/lib/llm-client.ts`; док: `docs/README-internal.md`] |
| F19 | Авторинг: outline → de-hustle → scaffold → research/draft/review → orchestrate; CLI report-only, no-clobber | [код: `lib/authoring/`; док: `LMS/_template/AUTHORING.md`] |
| F20 | Отдельные изолированные курсы-тренажёры: речь и скорочтение (вне `content/` и registry) | [код: `lib/speech/`, `academy/lib/speedreading/`] |
| F21 | Сквозная картина курса (машина), флаг `features.assemblyMap` | [спек: `docs/superpowers/specs/2026-10-12-assembly-map-design.md`; код: `components/assembly/`] |
| F22 | Зеркало курса на GitHub Pages и сторож «страница не догрузилась → зеркало» | [спек: ts-gitbook-mirror; код: `lib/mirror.ts`, `lib/mirror-watchdog.ts`] |
| F23 | База знаний в Notion: книга модуль → юнит и словарь понятий, sync односторонний в CI | [код: `lib/notion-kb/`; спек: notion-kb] |
| F24 | Академия на synergify.com: открытые курсы и тренажёры без admission и обязательного входа; вход сохраняет прогресс | [спек: `docs/superpowers/specs/2027-01-01-academy-home-design.md` §5.4; код: `academy/app/`] |
| F25 | Home Worker сохраняет подписку, круг и почтовый логотип; прежнюю главную отдаёт до cutover | [спек: `docs/superpowers/specs/2027-01-01-academy-home-design.md` §7, §9; код: `synergify/src/`, `synergify/wrangler.toml`] |
| F26 | Курс в Telegram-боте с чатом по материалам | [спек: `docs/superpowers/specs/2026-10-13-telegram-course-bot-design.md`] — статус реализации не сверен |
| F27 | Слой сообщества — связь с Telegram-группой; инвайты через бота под флагом | [спек: `docs/superpowers/specs/2026-09-28-community-layer.md`; код: `lib/community.ts`] |
| F28 | Онбординг: развилка «криэйтор / предприниматель» + сквозная задача (русла) | [спек: `docs/superpowers/specs/2026-09-28-onboarding-fork-task-routes.md`; код: `llm-service/src/task-route.ts`] — полнота не сверена |
| F29 | Живой круг: запись с подтверждением в отдельные списки по языку; дата из конфигурации, ссылка письмом | [спек: `docs/superpowers/specs/2027-01-01-academy-home-design.md` §5.2; код: `LMS/circle.json`] |
| F30 | Вход мастеров: условия и форма через службу заботы; гостевой мастер может вести целый курс после зелёных проверок и мерджа владельцем | [спек: `docs/superpowers/specs/2027-01-01-academy-home-design.md` §5.3, §11] |
| F31 | Оболочка академии: EN в корне, RU в `/ru/`; в курсах RU в корне курса, EN в `/en/` | [спек: `docs/superpowers/specs/2027-01-01-academy-home-design.md` §4] |

## 5. Нефункциональные требования

### Приватность и данные

- RPG-данные — только у клиента (localStorage); сервер хранит intake-профиль и прогресс уроков. [док: `AGENTS.md` §RPG]
- Источник правды лидов — D1 `users` (email, дата, язык, источник, Telegram-handle). [док: `AGENTS.md` §CRM pipeline]
- Owner-статистика и сводка самопроверок — только агрегаты, не публично. [док: `AGENTS.md` §Owner learner-stats; `README.md`]
- Оплата — Stripe-hosted Checkout, платформа карт не видит; цена товара — из каталога, не от клиента.
  [док: `AGENTS.md` §Stripe checkout; код: `workers/src/handlers/checkout.ts`]
- Секреты — `wrangler secret` / секреты Actions, не в коде; клиент Notion маскирует токен в ошибках.
  [док: `AGENTS.md` §Backend; `docs/README-internal.md` §Notion]
- Репо публичный: никаких личных данных и внутренних путей. [док: `AGENTS.md` §Этот репо]
- Google OAuth: state-CSRF, PKCE S256, open-redirect guard, gate `email_verified`; `return_to` — только адрес курса из
  registry. [док: `docs/features.md` §Auth; код: `workers/src/lib/return-base.ts`]

### Платформа

- TypeScript; Next.js 16 (React 19) static export; Cloudflare Pages + один Cloudflare Worker; D1 (миграции 0001–0023);
  Hono для `llm-service`; Vitest. [док: `README.md` §Stack; `AGENTS.md` §Backend]
- Двуязычность RU + EN: тексты курсов — построчное зеркало, правятся одним коммитом; оболочка академии написана для читателей каждой локали.
  [док: `AGENTS.md` §Гварды контента]
- Доступность: `:focus-visible`, `prefers-reduced-motion`, skip-link, контраст WCAG AA под тестом.
  [код: `lib/a11y/contrast.test.ts`]
- Деградация: отказ `llm-service` → шаблонная проза, анкета собирается; сбой Notion не останавливает сайт и зеркало.
  [док: `docs/README-internal.md`]
- Деплой: push в `main` по путям `deploy.yml` выкатывает в прод. [док: `AGENTS.md` §Этот репо]
- Лицензия MIT. [док: `README.md`]

## 6. Метрики успеха

Целевых продуктовых метрик (число учеников, доля дошедших до сертификата, удержание, выручка support) в источниках
**нет** — вынесено в § 8. Что есть:

- Поверхность измерения: `GET /api/admin/stats` → `total`, `learners`, `intakeCompleted`. [код: `workers/src/handlers/stats.ts`]
- В беклоге — «воронка по источнику входа»: `users.source` пишется, но не сводится. [док: `BACKLOG.md` §Приёмы контент-операций]
- Качество — инварианты под тестами (учебная связка, целостность `_meta` и ссылок, компиляция MDX, вес картинки
  сборки ≤ 300 КБ). [код: `lib/content/*.test.ts`, `lib/assembly-weight.test.ts`]
- Стоп-критерий пилота учебной связки: если цели не формулируются проверяемыми, сначала правятся модули.
  [док: `docs/superpowers/research/2026-09-14-lms-prd-intake.md` §Синтез раунда]

## 7. Ограничения

- Edge-воркер не достаёт до гейтвея лаборатории, выставлять гейтвей наружу нельзя — отсюда отдельный `llm-service`
  за CF Access с собственным bearer. [док: `docs/README-internal.md` §LLM-вызовы]
- CI миграций D1 не катит: additive-миграции прода применяются вручную; применение 0023 к проду из репо не видно.
  [док: `AGENTS.md` §Backend]
- Тесты `workers/` требуют материализованного `packs/_active` (своего pretest нет); тесты `workers`, `synergify`,
  `llm-service` в CI не гоняются. [док: `AGENTS.md` §Стек]
- Сборки с `COURSE_BASE_PATH` в Git Bash ломаются (MSYS переписывает путь) — гонять из PowerShell. [док: `docs/README-internal.md`; `BACKLOG.md`]
- Четыре копии `model-kit.css` в разных приложениях лаборатории — фикс токена в одной не распространяется.
  [док: `docs/features.md` §A11y]
- Notion Free: больше одного участника в пространстве включает лимит блоков (403). [док: `docs/README-internal.md` §Notion]
- Курс описывает только то, что реально работает у автора, с датой; инструменты сверяются с каноном стека лаборатории.
  [док: `AGENTS.md` §Гварды контента]
- Каталог товаров дублирован между этим репо и сайтом автора (оба пусты). [док: `BACKLOG.md` «Один каталог товаров»]
- Спека экстракции называет remote `lms-engine` (private); фактический репо — `synergify-platform`, публичный.
  [спек: extraction §Решения владельца п. 1; док: `README.md`]

## Петли проекта

Шаблон PRD лаборатории, раздел 9а. Числа SC в § 6 нет, поэтому петля метрик опирается на то, что есть.

| Петля | Вход (сигнал) | Ритм | Кто исполняет | Ворота «оставить / откатить» | Стоп-критерий | Журнал |
|---|---|---|---|---|---|---|
| Живой круг | размер списка, участники, вернувшиеся и письма мастеров; ведущий считает вручную без трекеров | после трёх кругов | ведущий записывает, владелец решает | оставить, если приходят не друзья мастера и некоторые возвращаются на второй круг; переосмыслить поиск аудитории, если три круга подряд без новичка | решение после третьего круга; автоматизация писем ждёт его | ручные записи ведущего [спек: `docs/superpowers/specs/2027-01-01-academy-home-design.md` §5.2, §10] |
| Интейк | ссылки владельца, кандидаты `LMS#N` [док: `BACKLOG.md`] | по сигналу | агент по `/intake`, вердикт — владелец | строка в `BACKLOG.md` в том же коммите [док: `BACKLOG.md`] | — (постоянная) | `docs/superpowers/research/2026-09-14-lms-prd-intake.md` |
| Беклог | открытые пункты `BACKLOG.md`, §«Owner-gated» | по сессиям | агент; owner-gated — после слова владельца | `npm test` пакета зелёный, пункт закрыт заметкой «СДЕЛАНО <дата>» [док: `AGENTS.md` §Стек] | пункт без движения 60 дней — пересмотр с владельцем [агент] | `BACKLOG.md` |
| Качество | красный `npm test` в `deploy.yml`, сбой на проде | каждый push в `main` по путям деплоя [код: `.github/workflows/deploy.yml`] | CI, агент | тест воспроизводит сбой до правки и зелёный после; гварды контента `lib/content/*.test.ts` [код] | — | история GitHub Actions; `BACKLOG.md` |
| Метрики | `GET /api/admin/stats` (`learners`, `intakeCompleted`) [код: `workers/src/handlers/stats.ts`] | нет расписания [агент] | агент снимает, владелец читает | замер против порога; порогов нет — § 8 п. 1 [агент] | метрика не двигает решения 2 цикла — заменить [агент] | нет [агент] |
| Гигиена | lab-audit лаборатории, дрейф доков, устаревшие зависимости | при правке; Dependabot нет [агент] | агент | гейты репо: `npm test` и сборка в CI; код и док в одном коммите [док: `AGENTS.md`] | — | git log |
| Голос пользователя | отзывы учеников и ретро выпускника `POST /api/feedback` [код: `workers/src/handlers/feedback.ts`] | по мере отзывов; разбора по ритму нет [агент] | агент сводит, владелец решает | правка PRD/BACKLOG словом владельца | — | таблица отзывов в D1; `BACKLOG.md` |
| Улучшение скиллов и агентов | повторённый сбой промптов `llm-service/src/prompts.ts`, `lib/authoring/*-prompt.ts`, скилла `.claude/skills/nielsen-heuristics` [код] | ежемесячный прогон [агент] | агент | `skilleval`: новое лучше старого и «без скилла» на held-out кейсах; сейчас только юнит-тесты сборки промптов [агент] | не помогает 2 месячных прогона — снять | нет [агент] |

**Пробелы петель:**
- Нет целевых чисел успеха и снятия метрик по расписанию — петля метрик пустая до ответа на § 8 п. 1. [агент]
- Тесты `workers`, `synergify`, `llm-service` вне CI; Dependabot не настроен. [агент]
- Нет held-out кейсов для промптов `llm-service` и разбора отзывов по ритму. [агент]

## 8. Открытые вопросы

1. **Метрики успеха.** Что считать успехом платформы: учеников с прогрессом, дошедших до admission/сертификата,
   выпускников в группах, выручку support? Есть ли целевые числа и период? [агент]
2. **Первичный сегмент.** Решено: прибывший звёздный странник, затем мастер, затем ученик Точки Сборки. [спек: `docs/superpowers/specs/2027-01-01-academy-home-design.md` §11]
3. **Модель денег.** Курсы бесплатны; support и digital goods — единственный доход в коде, каталог пуст. Есть ли
   у платформы цель по выручке и связь с регистрацией нон-профита (`fb_3dc7f76f5f4e`)? [агент]
4. **Гостевые мастера.** Целые курсы разрешены; когда выносить pack гостя в отдельный репо — открыто. [спек: `docs/superpowers/specs/2027-01-01-academy-home-design.md` §11]
5. **Ф3 и Ф4.** Третий курс по wizard-пути (домен запаркован) и «Единый формат» модуля на все курсы
   (`docs/superpowers/specs/2026-08-08-unified-course-format-design.md`, статус «дизайн») — в объёме или нет? [агент]
6. **Расщепление «чистый движок» (вариант Б).** Схема есть в `docs/diagrams/`; когда и по какому сигналу? [агент]
7. **Один PRD или по PRD на курс.** Этот документ покрывает платформу; нужны ли отдельные продуктовые PRD курсов
   (ТС, «Тишина», ретрит, 1:1) с их аудиторией и метриками? [агент]
8. **Статус спек без пометки «реализовано».** Telegram-курс с чатом по материалам (F26), онбординг-русла (F28),
   слой сообщества (F27), эйдетика (`status 'soon'`) — что построено, что ждёт? Сверить по коду и закрыть строками
   в `BACKLOG.md`. [агент]
9. **Owner-gated хвост беклога.** Около 30 открытых пунктов ждут слова владельца (академия: воркбук, «прожить книгу»,
   «Мастер мира»; видео к модулям; GEO; новые курсы). Нужна очередь приоритетов. [док: `BACKLOG.md` §Owner-gated]
10. **Миграция 0023 в проде.** Применена ли — из репо не видно. [док: `AGENTS.md` §Backend]
11. **Тесты вне CI.** Включать ли `workers`, `synergify`, `llm-service` в CI, раз прод API деплоится отсюда? [агент]

## 9. Ссылки

**Задачи:** `BACKLOG.md` (корень репо; решения владельца — §«Решено владельцем», ждут — §«Owner-gated»).

**Обзор и устройство:** `README.md` · `AGENTS.md` · `docs/README-internal.md` · `docs/features.md` ·
`LMS/_template/AUTHORING.md` · `LMS/_template/AUTHORING-MODULE.md` · `LMS/_template/CHECKLIST.md` · `llm-service/README.md`.

**Спеки** (`docs/superpowers/specs/`):

| Тема | Спек | План |
|---|---|---|
| Экстракция платформы, модель «движок + pack» | `2026-08-06-synergify-platform-extraction-design.md` | `plans/2026-08-06-f1-packification.md` |
| Единый формат модуля | `2026-08-08-unified-course-format-design.md` | — |
| Учебная связка | `2026-09-14-learning-alignment-design.md` | `plans/2026-09-14-learning-alignment.md` |
| README-витрина | `2026-09-26-readme-showcase-design.md` | — |
| Слой сообщества | `2026-09-28-community-layer.md` | — |
| Эйдетика (академия) | `2026-09-28-eidetics.md` | — |
| Пример из интереса ученика | `2026-09-28-interest-example.md` | — |
| Представления урока | `2026-09-28-lesson-views.md` | — |
| Онбординг: развилка и русла | `2026-09-28-onboarding-fork-task-routes.md` | — |
| Зеркало ts-gitbook | `2026-10-11-ts-gitbook-mirror-design.md` | `plans/2026-10-11-ts-gitbook-mirror.md` |
| Сквозная картина (машина) | `2026-10-12-assembly-map-design.md`, `2026-10-12-assembly-car-profile.md` | `plans/2026-10-12-assembly-map.md` |
| Курс в Telegram-боте | `2026-10-13-telegram-course-bot-design.md` | — |
| База знаний в Notion | `2026-11-01-notion-kb-design.md` | `plans/2026-11-01-notion-kb.md` |

**Исследования** (`docs/superpowers/research/`): `2026-09-14-lms-prd-intake.md` (intake `LMS#1–#38`) ·
`2026-10-04-ts-semantic-audit.md` · `2026-08-08-meditation-course-evidence.md` · `2026-11-18-faceless-course-retelling.md`.

**Схемы:** `docs/diagrams/2026-08-06-platform-topology.html`, `docs/diagrams/2026-08-06-platform-topology-pure-engine.html`.
