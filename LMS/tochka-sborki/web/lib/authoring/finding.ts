export interface Finding {
  level: 'error' | 'warning' | 'info'
  file: string
  line: number
  rule: string
  msg: string
}

export function formatFinding({ file, line, level, rule, msg }: Finding): string {
  return `${file}:${line} ${level} ${rule} ${msg}`
}

export function lineAt(source: string, offset: number): number {
  return source.slice(0, offset).split(/\r\n?|\n/).length
}

export function normalizeEol(text: string): string {
  return text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
}

export const PHASES = ['activation', 'reflection', 'concept', 'practice'] as const

export function phaseBlock(mdx: string, type: typeof PHASES[number]) {
  return new RegExp(`<Phase type="${type}">([\\s\\S]*?)</Phase>`).exec(mdx)
}

/** Anchor a phase-order finding at the first unexpected tag, or EOF for a missing final phase. */
export function phaseOrderFinding(mdx: string, file: string): Finding | undefined {
  const phases = [...mdx.matchAll(/<Phase type="(\w+)">/g)]
  const found = phases.map(m => m[1])
  if (found.join(',') === PHASES.join(',')) return
  const mismatch = found.findIndex((type, i) => type !== PHASES[i])
  return {
    level: 'error', file, line: lineAt(mdx, phases[mismatch]?.index ?? mdx.length), rule: 'phase-order',
    msg: `phases: expected order ${PHASES.join(' -> ')} (got ${found.join(' -> ') || 'none'})`,
  }
}
