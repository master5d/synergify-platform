import { isEideticsLive } from './eidetics/course'
import { writtenEideticsSlugs } from './eidetics/lessons'
import { shellPath, TOOL_ROUTES } from './paths'
import { GUIDES } from './retreat-regions/regions'
import { writtenSpeedreadingSlugs } from './speedreading/lessons'

const corePages = [
  '', 'rules', 'care', 'masters',
  'trainers', 'trainers/rsvp', 'trainers/schulte', 'trainers/test',
  ...writtenSpeedreadingSlugs().map((slug) => `trainers/${slug}`),
  'tools',
  ...Object.keys(TOOL_ROUTES).map((name) => `tools/${name}`),
  ...GUIDES.map(({ slug }) => `tools/regions/${slug}`),
]

const eideticsPages = [
  'trainers/eidetics', 'trainers/eidetics/series', 'trainers/eidetics/palace',
  ...writtenEideticsSlugs().map((slug) => `trainers/eidetics/${slug}`),
]

export const publicShellPages = isEideticsLive() ? [...corePages, ...eideticsPages] : corePages

export const shellPaths = [...corePages, ...eideticsPages].flatMap((name) =>
  [shellPath('en', name), shellPath('ru', name)],
)
