const TABLE_ROW = 'A Markdown table row combines several cells on one line.'
const CRISIS_SUMMARY = 'The recap keeps both step five and the international crisis-line directory together.'

interface LongSentenceException {
  path: string
  row?: string
  sentence?: RegExp
  reason: string
}

// Use stable text anchors so inserting Markdown above a passage never shifts its exception.
const exceptions: LongSentenceException[] = [
  { path: 'tochka-sborki/content/en/04-prompt-engineering/u3-magic-words.mdx', row: '| Hallucinations |', reason: TABLE_ROW },
  { path: 'tochka-sborki/content/en/07-tools/u6-pendel.mdx', row: '| 1. File size and monoliths |', reason: TABLE_ROW },
  { path: 'tochka-sborki/content/en/07-tools/u6-pendel.mdx', row: '| 2. Inline styles and mixed layers |', reason: TABLE_ROW },
  { path: 'tochka-sborki/content/en/07-tools/u6-pendel.mdx', row: '| 3. Clutter in agent settings |', reason: TABLE_ROW },
  { path: 'tochka-sborki/content/ru/07-tools/u6-pendel.mdx', row: '| 1. Размер файлов и монолиты |', reason: TABLE_ROW },
  { path: 'tochka-sborki/content/ru/07-tools/u6-pendel.mdx', row: '| 3. Мусор в настройках агента |', reason: TABLE_ROW },
  {
    path: 'living-practice/content/ru/01-living-practice/u7-razgovor-s-ii.mdx',
    sentence: /в пятом шаге.*findahelpline/,
    reason: CRISIS_SUMMARY,
  },
  {
    path: 'living-practice/content/en/01-living-practice/u7-razgovor-s-ii.mdx',
    sentence: /in step five.*findahelpline/,
    reason: CRISIS_SUMMARY,
  },
  {
    path: 'tochka-sborki/content/ru/04-prompt-engineering/u2-spec-formula.mdx',
    sentence: /четыре части CTID на пять разделов|Контекст CTID раскрывается/,
    reason: 'The enumeration maps the CTID mnemonic to the five sections of the brief.',
  },
]

export function longSentenceException(file: string, text: string, sentence: string): string | undefined {
  const path = '/' + file.replace(/\\/g, '/')
  return exceptions.find(e =>
    path.endsWith(`/packs/${e.path}`) &&
    (e.row ? text.startsWith(e.row) : e.sentence?.test(sentence)),
  )?.reason
}
