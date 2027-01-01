// web/lib/materials.ts
// Declarative Course Materials manifest. The engine renders any course's materials from this
// data (MaterialsSection); a future course swaps the manifest, not the component. Scaffold.
import type { Bi } from './course.config'

export type MaterialKind = 'template' | 'link' | 'tool'

export interface Material {
  kind: MaterialKind
  title: Bi
  description?: Bi
  href: string
  hrefRu?: string
  /** True for off-site links (open in a new tab). Keep in sync with the href. */
  external?: boolean
}

export interface MaterialGroup {
  label: Bi
  items: Material[]
}

/** http(s):// → external; anything else (relative path) is internal. */
export function isExternalHref(href: string): boolean {
  return /^https?:\/\//.test(href)
}

export const COURSE_MATERIALS: MaterialGroup[] = [
  {
    label: { ru: 'Шаблоны', en: 'Templates' },
    items: [
      {
        kind: 'template',
        title: { ru: 'Устав агента', en: 'Agent Charter' },
        description: { ru: 'Заготовка system-промпта для твоего агента', en: 'A system-prompt starter for your agent' },
        href: '/materials/agent-charter.md',
      },
      {
        kind: 'template',
        title: { ru: 'Рецепты автоматизации', en: 'Automation Recipes' },
        description: { ru: 'Готовые паттерны агентных автоматизаций', en: 'Ready-made agentic automation patterns' },
        href: '/materials/automation-recipes.md',
      },
    ],
  },
  {
    label: { ru: 'Из курса', en: 'From the course' },
    items: [
      {
        kind: 'link',
        title: { ru: 'Стартер студента', en: 'Student starter' },
        description: {
          ru: 'Готовый проект для курса с любым агентом: AGENTS.md и память',
          en: 'A ready course project for any agent: AGENTS.md and memory',
        },
        href: '/starter/',
      },
      { kind: 'link', title: { ru: 'Шпаргалка', en: 'Cheatsheet' }, href: '/cheatsheet/' },
      { kind: 'link', title: { ru: 'Дорожная карта', en: 'Roadmap' }, href: '/roadmap/' },
      { kind: 'link', title: { ru: 'Установка стека (macOS/Linux)', en: 'Install the stack (macOS/Linux)' }, href: '/install.sh' },
      { kind: 'link', title: { ru: 'Установка стека (Windows)', en: 'Install the stack (Windows)' }, href: '/install.ps1' },
      { kind: 'link', title: { ru: 'Установка за файрволом (cloud-relay)', en: 'Install behind a firewall (cloud relay)' }, href: '/install-gfw.sh' },
      { kind: 'link', title: { ru: 'Установка за файрволом (PowerShell)', en: 'Install behind a firewall (PowerShell)' }, href: '/install-gfw.ps1' },
    ],
  },
  {
    // Внешние первоисточники. Ссылки ведут на АНГЛИЙСКИЕ оригиналы сознательно:
    // русские версии курсов Microsoft сделаны машинным переводчиком (Co-op Translator,
    // дисклеймер стоит в шапке каждого файла). Русскую сторону мы пишем сами.
    label: { ru: 'Дальше и глубже', en: 'Going deeper' },
    items: [
      {
        kind: 'link',
        title: { ru: 'Курс Microsoft по агентам — карта на русском', en: 'Microsoft agents course — a Russian guide' },
        description: {
          ru: 'Наш путеводитель по 18 юнитам: что читать после какого модуля и что можно пропустить',
          en: 'Our guide to the 18 lessons: what to read after which module, and what to skip',
        },
        href: '/materials/ms-agents-map.md',
      },
      {
        kind: 'link',
        title: { ru: 'AI Agents for Beginners (оригинал, англ.)', en: 'AI Agents for Beginners (original)' },
        description: {
          ru: '18 юнитов от Microsoft про паттерны агентов, MCP, память и безопасность. MIT, обновляется регулярно',
          en: '18 lessons from Microsoft on agent patterns, MCP, memory and security. MIT, updated regularly',
        },
        href: 'https://github.com/microsoft/ai-agents-for-beginners',
        external: true,
      },
      {
        // intake LMS#4: huggingface/agents-course — Apache-2.0 (проверено 2026-09-28, push 2026-09-15).
        kind: 'link',
        title: { ru: 'Hugging Face Agents Course (англ.)', en: 'Hugging Face Agents Course' },
        description: {
          ru: 'Курс Hugging Face про агентов: как они устроены, агентные фреймворки на практике, финальный проект. Бесплатно, Apache-2.0',
          en: 'Hugging Face course on agents: how they work, agent frameworks in practice, a final project. Free, Apache-2.0',
        },
        href: 'https://huggingface.co/learn/agents-course',
        external: true,
      },
      {
        // intake LMS#4: закрытая платформа без открытой лицензии — только ссылкой.
        kind: 'link',
        title: { ru: 'Короткие курсы DeepLearning.AI (англ.)', en: 'DeepLearning.AI short courses' },
        description: {
          ru: 'Часовые курсы про агентов, RAG и оркестрацию. Бесплатно, но закрытая платформа: нужна регистрация, лицензии нет',
          en: 'Hour-long courses on agents, RAG and orchestration. Free, but a closed platform: sign-up required, no open licence',
        },
        href: 'https://www.deeplearning.ai/courses/',
        external: true,
      },
    ],
  },
  {
    // Второй уровень: фундамент про модели и данные. Намеренно ПОСЛЕ основного курса —
    // ядро Точки Сборки про агентную практику; обучение моделей вынесено в опциональный
    // модуль 10-model-training (advanced), а здесь — его первоисточники.
    label: { ru: 'Фундамент: модели и данные', en: 'Foundations: models and data' },
    items: [
      {
        kind: 'link',
        title: { ru: 'Генеративный ИИ для начинающих', en: 'Generative AI for Beginners' },
        description: {
          ru: 'Как устроены большие модели изнутри: токены, эмбеддинги, дообучение. Microsoft, MIT',
          en: 'How large models work inside: tokens, embeddings, fine-tuning. Microsoft, MIT',
        },
        href: 'https://github.com/microsoft/generative-ai-for-beginners',
        external: true,
      },
      {
        kind: 'link',
        title: { ru: 'Машинное обучение для начинающих', en: 'Machine Learning for Beginners' },
        description: {
          ru: 'Классический ML до эпохи LLM — то, на чём всё стоит. Microsoft, MIT',
          en: 'Classical ML from before the LLM era — the ground everything stands on. Microsoft, MIT',
        },
        href: 'https://github.com/microsoft/ML-For-Beginners',
        external: true,
      },
      {
        kind: 'link',
        title: { ru: 'Данные и аналитика для начинающих', en: 'Data Science for Beginners' },
        description: {
          ru: 'Работа с данными: сбор, чистка, визуализация. Microsoft, MIT',
          en: 'Working with data: collection, cleaning, visualisation. Microsoft, MIT',
        },
        href: 'https://github.com/microsoft/Data-Science-For-Beginners',
        external: true,
      },
      {
        kind: 'link',
        title: { ru: 'LLM Course от Hugging Face', en: 'Hugging Face LLM Course' },
        description: {
          ru: 'Трансформеры и экосистема Hugging Face изнутри — теория к модулю «Обучение моделей». Apache-2.0',
          en: 'Transformers and the Hugging Face ecosystem from the inside — theory for the Model Training module. Apache-2.0',
        },
        href: 'https://huggingface.co/learn/llm-course',
        external: true,
      },
      {
        kind: 'link',
        title: { ru: 'smol-course: дообучение малых моделей', en: 'smol-course: fine-tuning small models' },
        description: {
          ru: 'Практический курс Hugging Face: SFT, LoRA, оценка на малых моделях — основа практики модуля «Обучение моделей». Apache-2.0',
          en: 'A hands-on Hugging Face course: SFT, LoRA, evaluation on small models — the basis of the Model Training practice. Apache-2.0',
        },
        href: 'https://github.com/huggingface/smol-course',
        external: true,
      },
      // intake LMS#21: только ссылкой на оригинал — лицензия у Space не указана,
      // русские PDF-переводы из Telegram не перезаливаем.
      {
        kind: 'link',
        title: { ru: 'The Smol Training Playbook (англ.)', en: 'The Smol Training Playbook' },
        description: {
          ru: 'Hugging Face о том, как на практике обучают и дообучают LLM: данные, претрейн, пост-тренинг. Чтение к модулю «Обучение моделей»',
          en: 'Hugging Face on how LLMs are actually trained and fine-tuned: data, pre-training, post-training. Reading for the Model Training module',
        },
        href: 'https://huggingface.co/spaces/HuggingFaceTB/smol-training-playbook',
        external: true,
      },
      {
        kind: 'link',
        title: { ru: 'LLM Evaluation Guidebook (англ.)', en: 'LLM Evaluation Guidebook' },
        description: {
          ru: 'Hugging Face о том, как устроены бенчмарки и как оценить модель под свою задачу, включая свои «вайб-тесты»',
          en: 'Hugging Face on how benchmarks work and how to evaluate a model for your own task, including your own "vibe tests"',
        },
        href: 'https://huggingface.co/spaces/OpenEvals/evaluation-guidebook',
        external: true,
      },
    ],
  },
  {
    // intake LMS#32: spec-driven фреймворки процесса. Оба MIT. Лаборатория курса сама работает на superpowers.
    label: { ru: 'Процесс для проектов побольше', en: 'Process for bigger projects' },
    items: [
      {
        kind: 'link',
        title: { ru: 'Superpowers (англ.)', en: 'Superpowers' },
        description: {
          ru: 'Набор Skills для Claude Code: сначала план, потом тесты и код, затем ревью. Нужен, когда проект дольше одного вечера. MIT',
          en: 'A skill set for Claude Code: plan first, then tests and code, then review. Useful once a project outgrows one evening. MIT',
        },
        href: 'https://github.com/obra/superpowers',
        external: true,
      },
      {
        kind: 'link',
        title: { ru: 'Spec Kit от GitHub (англ.)', en: 'GitHub Spec Kit' },
        description: {
          ru: 'Разработка от спецификации: сначала описываешь, что строишь, агент строит по описанию. Работает с разными агентами. MIT',
          en: 'Spec-driven development: describe what you are building first, the agent builds from the description. Works with several agents. MIT',
        },
        href: 'https://github.com/github/spec-kit',
        external: true,
      },
    ],
  },
  {
    // intake LMS#35: первоисточники вместо PDF-компиляции без лицензии. Сверены 2026-10-11.
    label: { ru: 'Обвязка агента (harness)', en: 'The agent harness' },
    items: [
      {
        kind: 'link',
        title: { ru: 'OpenAI: Harness engineering (англ.)', en: 'OpenAI: Harness engineering' },
        description: {
          ru: 'Как команда OpenAI за пять месяцев собрала продукт, где весь код пишет Codex, а люди строят обвязку: документы, проверки, линтеры',
          en: 'How an OpenAI team built a product in five months where Codex writes all the code and humans build the harness: docs, checks, linters',
        },
        href: 'https://openai.com/index/harness-engineering/',
        external: true,
      },
      {
        kind: 'link',
        title: { ru: 'LangChain: Improving Deep Agents with harness engineering (англ.)', en: 'LangChain: Improving Deep Agents with harness engineering' },
        description: {
          ru: 'Та же модель, другая обвязка: +13,7 пункта в Terminal Bench 2.0, детектор зацикливания, «сэндвич» глубины рассуждения',
          en: 'Same model, different harness: +13.7 points on Terminal Bench 2.0, a loop detector, a reasoning-depth "sandwich"',
        },
        href: 'https://www.langchain.com/blog/improving-deep-agents-with-harness-engineering',
        external: true,
      },
      {
        kind: 'link',
        title: { ru: 'ETH Zurich: помогает ли AGENTS.md агентам (англ.)', en: 'ETH Zurich: are AGENTS.md files helpful for coding agents?' },
        description: {
          ru: 'Исследование 2026 года: файлы контекста в среднем не повышают успех и удорожают работу; полезны только нестандартные правила. CC BY 4.0',
          en: 'A 2026 study: context files don\'t raise success on average and add cost; only non-standard rules help. CC BY 4.0',
        },
        href: 'https://arxiv.org/abs/2602.11988',
        external: true,
      },
    ],
  },
  {
    label: { ru: 'Agent SDK: от CLI к своему агенту', en: 'Agent SDK: from the CLI to your own agent' },
    items: [
      {
        kind: 'link',
        title: { ru: 'Документация Agent SDK (англ.)', en: 'Agent SDK documentation' },
        description: {
          ru: 'Тот же агентный цикл, что в Claude Code, как библиотека для TypeScript и Python; для себя — по подписке, для продукта — API-ключ клиента',
          en: 'The same agent loop as Claude Code, available as a TypeScript and Python library; your own subscription for yourself, the client\'s API key for a product',
        },
        href: 'https://code.claude.com/docs/en/agent-sdk',
        external: true,
      },
      {
        kind: 'link',
        title: { ru: 'Демо от Anthropic (англ.)', en: 'Anthropic demos' },
        description: {
          ru: 'Email-агент, research-агент и простой чат; для локальной разработки, не для production',
          en: 'An email agent, a research agent, and a simple chat; for local development, not production',
        },
        href: 'https://github.com/anthropics/claude-agent-sdk-demos',
        external: true,
      },
    ],
  },
  {
    // Первоисточники опционального модуля 11-second-brain: юниты пересказывают официальные доки,
    // а первоисточник главнее (Channels — research preview, синтаксис может меняться).
    label: { ru: 'Второй мозг: первоисточники', en: 'Second brain: primary sources' },
    items: [
      {
        kind: 'link',
        title: { ru: 'Channels в Claude Code (англ.)', en: 'Channels in Claude Code' },
        description: {
          ru: 'Официальная документация: как подключить Telegram, Discord или iMessage к своей сессии и закрыть доступ чужим. Research preview',
          en: 'Official documentation: connecting Telegram, Discord or iMessage to your own session and locking out strangers. Research preview',
        },
        href: 'https://code.claude.com/docs/en/channels',
        external: true,
      },
      {
        kind: 'link',
        title: { ru: 'Открытый формат Agent Skills (англ.)', en: 'The open Agent Skills format' },
        description: {
          ru: 'Спецификация Skill-папки с SKILL.md и список агентов, которые её читают',
          en: 'The spec for a skill folder with SKILL.md and a list of agents that read it',
        },
        href: 'https://agentskills.io',
        external: true,
      },
    ],
  },
  {
    label: { ru: 'Инструменты стека', en: 'Stack tools' },
    items: [
      { kind: 'tool', title: { ru: 'Claude Code', en: 'Claude Code' }, href: 'https://claude.com/claude-code', external: true },
      { kind: 'tool', title: { ru: 'OpenAI Codex', en: 'OpenAI Codex' }, href: 'https://openai.com/codex/', external: true },
      { kind: 'tool', title: { ru: 'OpenRouter', en: 'OpenRouter' }, href: 'https://openrouter.ai', external: true },
      { kind: 'tool', title: { ru: 'LiteLLM', en: 'LiteLLM' }, href: 'https://litellm.ai', external: true },
    ],
  },
]
