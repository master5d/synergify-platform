# AGENTS.md — lms-engine (synergify-platform)

Файл — для агентов в рабочей копии владельца.

Общий контракт лаборатории владельца действует и в этом репо (Codex читает AGENTS.md
от корня своего git-репо, поэтому главное повторено здесь). Самое критичное, сжато:

- **LLM — только через гейтвей лаборатории:** pool-алиасы; никаких сырых имён моделей,
  провайдерских SDK и ключей.
- **Git — поимённо:** `git add <файл>`, не `-A` / `.`; перед коммитом `git status` (коммит берёт
  весь индекс); `reset --hard` / `push --force` / `checkout --` — только по просьбе владельца.
- **Секреты** — не в argv, URL, на экране и в логах; живут в env-файлах.
- **Процессы снимать только по PID**, никогда по имени.
- **Честные exit-коды:** FAIL — значит ненулевой код; статус пайпом не красть.
- **Файлы — UTF-8 без BOM** (голый `>` в Windows PowerShell пишет UTF-16LE).
- **Таймауты на всей сети.**

## Этот репо

- Репо публичный: никаких личных данных и внутренних путей.
- Контекст репо для агентов (стек, тесты, правила) — в этом `AGENTS.md`.
- Обзор — `README.md`, устройство и контракт pack'а — `docs/README-internal.md`.
- Push в `main` по путям из `.github/workflows/deploy.yml` деплоит в Cloudflare.

> Перенесено 2026-10-04 из `mc_hub/CLAUDE.md` при переезде курса, академии и worker в этот репо (2026-08-06).
> Разделы ниже — как были в mc_hub, без переписывания: пути `LMS/…`, `workers/…`, `academy/…` теперь
> относительно корня ЭТОГО репо. Это снимок знаний на момент переезда — при расхождении с кодом прав код;
> найденный дрейф правь здесь. Обзор репо — `README.md`, устройство и контракт pack'а — `docs/README-internal.md`,
> задачи — `BACKLOG.md`.

Подробности разделов ниже вынесены в тематические файлы; найденный дрейф правь в файле соответствующей темы.

## Проект
Академия Synergema Authentica Starseed Holon Academy — на `synergify.com`: оболочка EN в `/`, RU в `/ru/`.
Курсы и тренажёры открыты; вход нужен только для сохранения прогресса. Внутри курсов RU остаётся в корне,
EN — в `/en/`. Следующий круг: `LMS/circle.json`, `startsAt` с часовым поясом или `null`;
прошедшая или незаданная дата заменяется сообщением о письме. Состав мастеров — `LMS/masters.json`,
имя `null` означает свободное место. Cutover ещё предстоит: порядок и открытые шаги — в `BACKLOG.md`.
Home Worker `synergify/` сохраняет `/api/subscribe`, `/api/circle`, `/bimi-logo.svg`; остальное на домене отдаёт Pages;
контракт подписки нужен также форме на mamaev.coach.
Точка Сборки — открытый курс по agentic AI в потоке. **Agent-agnostic**: концепции работают с Claude Code, Codex, Hermes и др. (агенты автора; Aider/Cline убраны 2026-10-11 — у автора их нет). 10 модулей (ядро 00-08 + опциональный 09-ai-notebook) + упражнения + шпаргалка. **Bilingual**: RU (основной) + EN (`/en/` маршруты). Refactor 2026-05-18: добавлен модуль 03-stack-selection (Behind-GFW + Sovereign), модули 03→04 ... 07→08.

## Подробности по темам

Пути в тематических файлах указаны относительно корня репозитория или каталога пакета, названного в разделе.

| Файл | Когда читать |
| --- | --- |
| [backend.md](docs/agents/backend.md) | открой ПЕРЕД правкой API, D1, рассылок, Telegram или Stripe |
| [rpg.md](docs/agents/rpg.md) | открой ПЕРЕД правкой intake, прогрессии, профиля или wellbeing |
| [course-content.md](docs/agents/course-content.md) | открой ПЕРЕД правкой шапки, уроков, маршрутов или материалов курса |
| [assembly-map.md](docs/agents/assembly-map.md) | открой ПЕРЕД правкой карты сборки, растра или зон подсветки |
| [notebook.md](docs/agents/notebook.md) | открой ПЕРЕД правкой /notebook или опциональных модулей |
| [notion-kb.md](docs/agents/notion-kb.md) | открой ПЕРЕД правкой словаря или публикации в Notion |

- Пункты `BACKLOG.md` в разделе «Owner-gated» требуют согласия владельца.

## Стек

### Контент (Markdown)
- Markdown (весь контент курса)
- Marp (конвертация .md → слайды HTML/PDF/PPTX)
- Firecrawl (веб-скрапинг в Meeting 5)

### Web / LMS (папка `LMS/tochka-sborki/web/`)
- Next.js 16 App Router, `output: 'export'` (статичный сайт), `trailingSlash: true`
- MDX (`next-mdx-remote`) — контент из `packs/<pack>/content/{ru,en}/**` (активный pack — `packs/_active`)
- Локализация: `packs/<pack>/dictionaries.ts` (RU+EN; стаб `lib/dictionaries.ts`), компоненты принимают `locale`
- CSS Custom Properties + Tailwind 4 — light/dark темы через `data-theme` (`light`/`dark`), дефолт = система (prefers-color-scheme), выбор в nav (`lib/theme-pref.ts` + `ThemeProvider` + 3-сегментный `ThemeToggle`); FOUC-guard inline-скрипт в `layout`
- Cloudflare Pages хостинг + CF Worker для API (`workers/`)
- GitHub Actions — CI/CD (`.github/workflows/deploy.yml`)
- Vitest — тесты в каждом пакете (`*.test.ts` рядом с кодом; у web — десятки файлов под `lib/`, `app/`, `components/`).
  Прогон (каждая строка — от корня репо; проверено 2026-10-13 на чистом клоне). CI (`deploy.yml`) гоняет
  тесты web (+ под каждым pack'ом в `build-packs`) и academy (шаг `Test academy` в `deploy-academy`, с 2026-10-17 —
  красный тест останавливает деплой академии); workers/synergify/llm-service — только локально:
  ```bash
  cd LMS/tochka-sborki/web && npm ci && npm test        # pretest сам зовёт select-pack.mjs
  # workers: сначала материализовать packs/_active — без него 6 файлов падают на `@pack/*`
  # (своего pretest у workers нет; в deploy.yml тот же шаг перед `wrangler deploy`)
  cd LMS/tochka-sborki/web && node scripts/select-pack.mjs
  cd workers && npm ci && npm test
  cd synergify && npm ci && npm test
  cd llm-service && npm ci && npm test
  cd academy && npm ci && npm test
  ```

Для сборки web запускай `npx next build` из `LMS/tochka-sborki/web/` с активным pack’ом.

### Backend (`workers/`)

- **CRM pipeline** хранит лиды в D1 `users`; витрина `/admin/leads`, CSV и backfill доступны владельцу. [Backend](docs/agents/backend.md)
- **Owner learner-stats** и сводка самопроверок доступны владельцу; статистика без нон-профит-копи. [Backend](docs/agents/backend.md)
- **Telegram** Mini App и companion bot работают в проде; auth проверяет подпись `initData`, webhook проверяет secret-token. [Backend](docs/agents/backend.md)
- **Stripe checkout** обслуживает поддержку и покупки у автора (ИП); курсы бесплатны, формулировки «нонпрофит» и «tax-deductible» запрещены. [Backend](docs/agents/backend.md)
- Цена товара берётся из серверного каталога, сумма поддержки проверяется на сервере, Stripe webhook требует подпись. Go-live цифровых товаров выполняет владелец. [Backend](docs/agents/backend.md)
- Stripe в проде использует ограниченный ключ Checkout Sessions Write и новый аккаунт вне управления Luma. [Backend](docs/agents/backend.md)
- Additive-миграции D1 в проде выполняются через Cloudflare-api MCP `/query`; `wrangler migrations apply` для прода запрещён. [Backend](docs/agents/backend.md)
- LLM-вызовы воркера проходят только через `llm-service/`. [Backend](docs/agents/backend.md)

## RPG / геймификация (LMS/tochka-sborki/web/)

Поверх LMS построен RPG-слой. Все статичные данные — клиентские (localStorage); сервер хранит только intake-профиль и прогресс уроков. [RPG](docs/agents/rpg.md)
- В activation/reflection запрещены поля ввода и глаголы, предлагающие ввод; в puzzle-break исключены score, streak и shaming. [RPG](docs/agents/rpg.md)

## Платформа / scaffold + learn-with-AI (LMS/tochka-sborki/web/)
Карта фич платформы с путями и статусами эпиков — `docs/features.md` (перенесено дословно 2026-10-04).
Здесь — только перечень, чтобы не изобретать существующее, и инварианты, которые ломают сборку или изоляцию:
- LMS-scaffold
- Course-authoring engine
- Clarity-first guardrail
- Лендинг-витрина
- learn-with-AI
- PWA
- SEO bilingual
- A11y baseline
- Lite-mode / low-bandwidth
- Captions/transcripts
- Learn-mode walkthrough embed
- Сертификат
- S.A.S.H.A academy-слой
- Sovereign prompt-emitter семья
- ИГИ ритуал
- matching = ЯДРО SHIPPED
- group-mentor SHIPPED
- acceleration SHIPPED
- Dormant far-pillar: только Web3/DAO fb_029568
- Auth = провайдер-агностичный session-слой
- Speech-курс = ОТДЕЛЬНЫЙ изолированный курс
- Скорочтение = ОТДЕЛЬНЫЙ изолированный hybrid-эпик COMPLETE (S1-S5)
- `/exercises` опц. треки

**Инварианты (полный текст — в карте):**
- Speech-курс и Скорочтение — ОТДЕЛЬНЫЕ изолированные курсы под `lib/speech/`, `lib/speedreading/` (НЕ `content/`: засорит scanner/RPG/`MODULE_SLUGS`).
- Metadata-routes (`app/sitemap.ts`, `app/robots.ts`, `app/manifest.ts`) требуют `export const dynamic = 'force-static'` — иначе static export падает.
- Authoring и prompt-emitter семья — sovereign: ноль LLM-клиентов/ключей/deps в репо, прозу пишет агент автора.
- `resolveCaptionTrack` ставит `<track kind="captions">` ТОЛЬКО на self-hosted `<video>`, не на cross-origin embed.
- Auth: все провайдеры (magic-link, Telegram, Google OAuth) минтят ОДИН `session` JWT-cookie; `requireAuth`/`requireOwner` читают только его.
- `LMS/registry.json` — единственный источник identity курсов (registry-SoT); `lib/course.ts` `COURSE` — единый источник бренда/домена, не хардкод.

## Шапка курса и гварды контента (сессия 2026-08-03/04)

- Шапка сжимается и прокручивается по базовым правилам макета; настройки остаются доступны, короткий email сохраняет место в шапке, skip-link при фокусе остаётся в потоке. [Гварды курса](docs/agents/course-content.md)
- В `/try` запрещён запрос email для доступа; первый шаг цепочки `touchesFiles` запрещает правки, а переписывающие шаги требуют пути отката. [Гварды курса](docs/agents/course-content.md)
- Ссылки из `/en/` ведут на английские версии уроков; раздел «Для кого» описывает стадии пути (читает / понимает зачем, но не знает как / упёрся в доступ / строит и ищет равных); чужие проценты туда не переносятся. [Гварды курса](docs/agents/course-content.md)

## Гварды контента после семантического аудита (2026-10-04)

- Уроки и обе локали регистрируются в `_meta.json`; ссылки, MDX и дорожная карта проходят контент-гварды. [Гварды курса](docs/agents/course-content.md)
- `OsBlock` принимает только `mac|windows`; activation/reflection исключают таблицы, длинные списки и код. Один образ на юнит, термины по канону. [Гварды курса](docs/agents/course-content.md)
- Правила без теста: RU и EN правятся одним коммитом (EN — построчное зеркало); контент-пакеты делегатов принимать
  только после `gen-lesson-views` + полного vitest + `tsc` под ОБА pack'а (`COURSE_PACK=living-practice npx tsc --noEmit`)
  и vitest под living-practice (`node scripts/select-pack.mjs living-practice && COURSE_PACK=living-practice npx vitest run`):
  CI `build-packs` гоняет тесты под каждым pack'ом — тест с литералом домена tochka-sborki покраснел в main 2026-10-11;
  при ревизии стека лаборатории (NAUTILUS `docs/history/stack.md`) — grep курса по снятым продуктам и узлам: курс
  описывает только то, что реально работает у автора, с датой.
  Grep по снятым продуктам не ловит то, чего у автора не было никогда (Aider/Cline прожили в курсе
  2026-05-19 → 2026-10-11): добавляя или оставляя в курсе инструмент, сверяй его с каноном стека
  (NAUTILUS `docs/cheatsheets/28-stack.md`) и списком ядер коробки (`core/agentbox/kernels/KERNELS` — goose,
  OpenCode, Pi, nanobot, CheetahClaws, dsh, Unreal Agent прошли bake-off), а не только с журналом снятого.

## Сквозная картина — автомобиль (2026-10-12, intake LMS#36)

- Обязательны `MachineDef.credit`, лимит веса, импорт pack-машины только из `@/lib/**` и контактный лист при приёмке новой зоны или основы. Зона только у нарисованной детали. [Карта сборки](docs/agents/assembly-map.md)
- При дорисовке явно перечислять области, которые требуется сохранить; неудачную деталь исправлять локально. [Карта сборки](docs/agents/assembly-map.md)

## Gemini-Notebook слой (2026-08-04, спек `2026-08-04-notebook-module-design`)

- `/notebook` открыт без почты; каждый промпт требует цитату. Модуль 09 вне ядра прогрессии; тестовые списки выводятся из канона. [Notebook](docs/agents/notebook.md)
- При EBUSY на `web/out` найти удерживающий процесс и снять его по PID; каталог не чистить. [Notebook](docs/agents/notebook.md)

## База знаний в Notion (2026-11, `lib/notion-kb/`)

- Источник текста — репозиторий, sync односторонний. Команды `node scripts/notion-kb.ts check|sync|status|smoke` и `npm run check:notion`. [Notion](docs/agents/notion-kb.md)
- `NOTION_KB_TOKEN` хранится только в BWS и секрете Actions; в пространство RAM приглашать только гостей. [Notion](docs/agents/notion-kb.md)
- Определения цитируются дословно из своей локали; модуль Node использует относительные импорты и целые операторы `import type`, без `enum`, `namespace`, parameter properties и алиасов `@/`. [Notion](docs/agents/notion-kb.md)
