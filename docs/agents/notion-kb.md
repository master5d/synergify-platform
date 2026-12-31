## База знаний в Notion (2026-11, `lib/notion-kb/`)
- Витрина «Точки Сборки» в Notion: книга (модуль → юнит) + словарь понятий. Текст живёт только в репо; sync односторонний
  (`node scripts/notion-kb.ts check|sync|status|smoke`, `npm run check:notion`). Устройство, CI, поведение корзины и лимит блоков —
  `docs/README-internal.md`, раздел «База знаний в Notion».
- Секрет `NOTION_KB_TOKEN` — только в BWS и секрете Actions; задача `deploy-notion` в `deploy.yml`. Пространство «RAM»: не
  приглашать участников (лимит блоков), только гостей.
- Словарь `packs/tochka-sborki/concepts.ts`: «Коротко» — дословная цитата из юнита (RU из RU, EN из EN), форма находит ≥ 2 юнита
  прозы в каждой локали; `term`/`short` подчиняются `glossary.ts`. Правишь юнит — `check` скажет, если цитата или заголовок разошлись.
- Код `lib/notion-kb/` грузится нативным Node (`registerHooks`): относительные импорты, `import type` целым оператором, без
  `enum`/`namespace`/parameter properties, без алиасов `@/`.
- Ссылка на базу в подвале сайта: `notionKbUrl` в `course.config.ts` pack'а (`null` — нет ссылки); в зеркале её нет.
