// web/lib/course.ts
// Central course config — the single source of brand/domain/locale for the LMS engine.
// First scaffold brick toward a multi-course platform: engine reads COURSE, not hardcoded
// literals. A future course swaps this file (+ content) instead of editing the engine.

/** Bilingual string used across the LMS (course materials, syllabus, dictionaries). */
export interface Bi { ru: string; en: string }

export const COURSE = {
  name: 'Точка Сборки',
  shortName: 'Точка Сборки',
  fullName: {
    ru: 'Точка Сборки — курс по vibe-кодингу',
    en: 'Tochka Sborki — a course on vibe coding',
  } as Bi,
  /** Описание для превью ссылок (meta description, Open Graph) и PWA-манифеста. */
  description: {
    ru: 'Открытый курс по AI-разработке и агентному программированию.',
    en: 'An open course on AI development and agentic programming.',
  } as Bi,
  // Single source of truth for SEO (sitemap/robots) and the PWA manifest. No trailing slash.
  domain: 'https://ai.synergify.com',
  /** Ключ курса в платформенном прогрессе (progress.course воркера, события → Listmonk). */
  progressKey: 'tochka-sborki',
  locales: ['ru', 'en'] as const,
  /** Представления юнита (LMS#8): что открывает вкладка «Конспект» по умолчанию, если у юнита есть пересказ.
   *  'paraphrase' — пересказ, кнопка «Показать дословно»; 'verbatim' — дословно, кнопка «Показать пересказ». */
  lessonViews: { summaryDefault: 'paraphrase' as 'paraphrase' | 'verbatim' },
  /** Педагогика (intake LMS#20, решение владельца 2026-09-28). pretest — в активации 1–2 самопроверки юнита
   *  «угадай до объяснения», ответ — в концепте (lib/pedagogy/pretest.ts); thinkFirst — «Конспект» и «Карта»
   *  открываются после 2–3 своих мыслей ученика (или «Пропустить»), мысли потом рядом с конспектом.
   *  fadeByChecks — опоры компаньона сдвигаются по результатам самопроверок, не только по анкете
   *  (lib/learn-prompt-fading.ts; BACKLOG «Педагогика 4/5»). */
  pedagogy: { pretest: true, thinkFirst: true, fadeByChecks: true },
  /** Какие слои движка включены у этого курса. Ядро гейтит поверхности по флагам,
   *  а не по имени pack'а: курс без RPG не должен носить чужой квест-обвес. */
  features: {
    googleSignIn: true,
    /** Квест-лог, профиль героя, синергемы, осколки. */
    rpg: true,
    /** Страница сертификата и ссылка на неё. */
    certificate: true,
    /** Ретро выпускника (до/после, промпт, план) на странице сертификата. */
    graduateRetro: true,
    /** Сквозная картина: машина, которую собирает ученик (components/assembly, спека 2026-10-12-assembly-map). */
    assemblyMap: true,
  },
  /** Двери на юнитах. auth — нужна сессия; intake — пройденный опросник профиля;
   *  admission — допуск академии (пройден курс-дверь). */
  gates: { auth: true, intake: true, admission: false },
  /** Зеркало для чтения (GitHub Pages, сборка COURSE_MIRROR=1). Задано — основной сайт ставит «сторожа»
   *  (lib/mirror-watchdog.ts): страница не догрузилась за 10 с → ссылка на тот же путь в зеркале. */
  mirrorUrl: 'https://master5d.github.io/ts-gitbook' as string | null,
  notionKbUrl: 'https://synergify.notion.site/40d96060a52d81f3b3fedd4be382f733' as string | null,
} as const
