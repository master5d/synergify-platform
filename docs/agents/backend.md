### Backend (`workers/`)
- CF Worker на `ai.synergify.com/api/*` (+ маршрут академии при cutover, `mamaev.coach/api/*`,
  `ai.mamaev.coach/api/*` — `workers/wrangler.toml`). Маршруты — `workers/src/index.ts`. Эндпоинты: auth
  (magic-link, Telegram, Google OAuth), progress (D1 SQLite), feedback, leads CRM и поверхности ниже.
- При cutover platform API получает `synergify.com/api/*`; home Worker сохраняет более конкретные маршруты
  `/api/subscribe`, `/api/circle` и `/bimi-logo.svg`. Контракт и CORS подписки для mamaev.coach сохраняются.
  До переключения home Worker также обслуживает прежнюю страницу; порядок — `BACKLOG.md`.
- **Почта = AWS SES** (`lib/ses.ts` `sendEmailSES`, SES v2 через `aws4fetch`; secrets `SES_ACCESS_KEY_ID`,
  `SES_SECRET_ACCESS_KEY`, опц. `SES_REGION`): magic-link, welcome, покупки, owner-notify, care-ответы. Resend
  из кода ушёл (в `Env` нет `RESEND_*`). Исход отправки magic-link пишется в `magic_links.send_status`
  (миграция 0023). Учебные цепочки идут не через SES, а через Listmonk tx (см. ниже).
- **CRM pipeline** (с 2026-06-15, заменил Notion+n8n): источник правды лидов — D1 `users`
  (email, created_at, language, source, telegram_handle), пишется на signup в `auth.ts`.
  Новый юзер → `ctx.waitUntil(addCrmContact())` (`lib/crm.ts`) кладёт подписчика в **Listmonk**-список
  (`POST /api/subscribers`, single opt-in, 409 = уже есть; env `LISTMONK_URL`, `LISTMONK_API_USER`,
  `LISTMONK_API_TOKEN`, `LISTMONK_CRM_LIST_ID` + `CF_ACCESS_CLIENT_*`; без них — no-op). Витрина —
  owner-gated `/admin/leads` (таблица + CSV + кнопка backfill `POST /api/admin/leads/sync-crm`, `handlers/leads.ts syncContacts`).
  n8n `mds-crm` и Notion CRM выведены (секреты `N8N_CRM_*` удалены 2026-06-16).
- **Поверхности с 2026-09** (кратко, подробности — в файлах и `BACKLOG.md`): учебные **email-цепочки**
  (`handlers/email-chain-cron.ts` + политика `lib/email-chains.ts`, Listmonk tx-шаблоны `workers/email-templates/`,
  флаг `EMAIL_CHAINS_ENABLED`, dry-run `GET /api/admin/email-chains/dry-run`, отписка `/api/email/unsubscribe`);
  **care desk** `/api/care` (`handlers/care.ts`); **сертификат** `GET /api/certificate/{code,verify}`
  (`handlers/certificate.ts`); **community invites** через бота (`lib/community.ts`, флаг `COMMUNITY_INVITES_ENABLED`);
  **spaced review** `POST /api/checks/answer` + owner-сводка `GET /api/admin/checks/summary` (`handlers/check-reviews.ts`,
  флаг `SPACED_REVIEW_ENABLED`); **progress events → Listmonk** (`lib/progress-events.ts`, флаг `PROGRESS_EVENTS_ENABLED`);
  академия `/api/academy/{admission,me}`, alumni `/api/alumni*`, content-demand `/api/admin/content-demand/*`.
  LLM-вызовы воркер делает только через `llm-service/` (`lib/llm-client.ts`; в `lib/gemini.ts` остался лишь шаблонный fallback).
- **Owner learner-stats** (split от fb_fb9fc1f8): `GET /api/admin/stats` (`handlers/stats.ts`, `requireOwner`, 3 D1-COUNT)
  → `{total, learners=COUNT(DISTINCT user_id) progress, intakeCompleted=COUNT(*) intake_profiles WHERE status='completed'}`
  → stat-strip на `/admin/leads` (`leads-client.tsx`, graceful-hide). Honest reporting, НЕ публично, БЕЗ нон-профит-копи.
- **Welcome email** (LIVE с 2026-06-22): новый юзер в `handleSendLink` получает ДВА письма — транзакционный
  magic-link (без изменений, лучшая доставляемость) + welcome (`lib/welcome-email.ts buildWelcomeEmail`/
  `sendWelcomeEmail`, bilingual, best-effort `ctx.waitUntil`, никогда не роняет signup). Идемпотентно через
  `isNewUser`/`newLead` (existing-юзер → только magic-link), без новой колонки. Копия = course-data в билдере
  (де-хастленный Cabral; founder-нота → меню → ОДИН CTA intake → cheatsheet → anti-fluff). `List-Unsubscribe:
  <mailto:OWNER_EMAIL>` (нативная кнопка Gmail/Apple Mail). Уходит через SES (`sendEmailSES`). Для учебных цепочек
  с 2026-09 есть свой роут отписки `/api/email/unsubscribe` (`users.email_optout`, one-click RFC 8058); welcome на него не переведён.
- D1 база `tochka-sborki-db`; секреты через `wrangler secret put` (не в коде). Миграции в репо — **0001–0023**
  (`workers/migrations/`; 0008 telegram_id, 0009 nudge cols, 0010 questions, 0011 purchases, …, 0023 magic_link send_status).
  Что применено к prod — из репо не видно, сверять по D1; применение 0018–0022 к prod записано в `BACKLOG.md`
  (слово владельца), про 0023 записи нет — не проверено из репо. Additive-миграции прода накатываются через
  Cloudflare-api MCP `/query` (zero-token), НЕ `wrangler migrations apply` (CI миграций не катит).
- **Telegram** (Mini App Phase 0 + companion bot Phase 1, оба LIVE; бот **@tochka_sborki_lms_bot**):
  - `POST /api/auth/telegram` — auth-мост: верифицирует подписанный `initData` (HMAC, `lib/telegram-initdata.ts`)
    → выдаёт тот же `session` JWT-cookie; hybrid identity (telegram_id → handle → native synthetic email). Web:
    `<TelegramAuthBridge>` авто-логинит когда LMS открыт как Telegram WebApp.
  - `POST /api/telegram/webhook` — бот (raw, без grammY; secret-token verify). Команды `/start` `/continue`
    (advisory drip — следующий незавершённый модуль из `lib/course-order.ts`) `/stop` `/ask` `/support`. `/ask` →
    лид в `questions` + owner-email (`lib/owner-notify.ts`) + handoff. Bilingual copy в `lib/bot-copy.ts`.
  - **`scheduled()` cron `0 16 * * *`** → `runDailyNudge` + `runEmailChains` (оба в `index.ts scheduled`). Nudge (`handlers/nudge-cron.ts`): один daily nudge по
    guard-chain `lib/nudge-policy.ts` (optout/throttle 20h/active/lapse 14d; reuse паттерна wellbeing select-nudge).
  - Go-live скрипты: `workers/scripts/telegram-go-live.ps1` (token + menu button + `-RegisterWebhook`).
  - Secrets: `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET`. Спека: `docs/superpowers/specs/2026-06-22-telegram-*`.
- **Stripe checkout** (engine; курсы всегда БЕСПЛАТНЫ — checkout только для support/tips + digital goods + physical
  later). **Framing = «поддержка/покупка у автора (ИП)», НЕ «нонпрофит/tax-deductible»** (нон-профит не
  зарегистрирован; до `fb_3dc7f76f5f4e`). Stripe-hosted Checkout Sessions (no PCI). Secrets `STRIPE_SECRET_KEY`
  (sandbox-LIVE; прод = restricted `rk_live` scope Checkout-Sessions-Write + новый аккаунт, НЕ Luma-managed) +
  `STRIPE_WEBHOOK_SECRET`. Скрипт `workers/scripts/stripe-set-key.ps1`.
  - **Slice 1 (support/PWYW)**: `POST /api/checkout/support` (`handlers/checkout.ts`), amount server-side $1–$1000
    (`lib/checkout.ts`), `submit_type=donate`. Web `/support` (пресеты $3/$7/$15 + custom) + бот `/support`.
  - **Slice 2 (digital goods, SHIPPED dark 2026-06-22)**: статичный каталог `lib/products.ts` (`PRODUCTS=[]` пока →
    фича тёмная; web-зеркала `lib/store/products.data.ts` в этом репо нет — магазин уехал, см. ниже; где зеркало сейчас — не проверено из репо). `POST /api/checkout/product` —
    цена из каталога (НЕ от клиента), `submit_type=pay`, `metadata[product_id/locale]`. `POST /api/stripe/webhook`
    (`handlers/stripe-webhook.ts`) — `Stripe-Signature` HMAC-verify (`lib/stripe-webhook.ts`, WebCrypto, 300s replay),
    идемпотентность `purchases.stripe_session_id UNIQUE` + `meta.changes`, доставка asset-ссылки письмом
    (`lib/purchase-email.ts`, SES best-effort, `delivered_at` = retry-маркер). **Магазин переехал на `mamaev.coach` (2026-08-02)**: страницы в `hub/`, из LMS и nav убраны;
    у product-чекаута свой `STORE_BASE`, support остался на курсе. Доставка: `delivery {kind:'url'}` реализована; `{kind:'r2'}` (presigned) отложена в свой слайс.
    Go-live (owner): добавить товары в `workers/src/lib/products.ts` и в web-каталог магазина (вне этого репо) + зарегистрировать webhook-эндпоинт + set `STRIPE_WEBHOOK_SECRET`.
