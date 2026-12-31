import { rates, type CheckResults } from './score.js'

export interface Pair {
  base: CheckResults
  current: CheckResults
}

export const VERDICT = {
  same: 'без изменений',
  insufficient: 'недостаточно повторов',
  unchecked: 'не проверено',
  noise: 'в пределах шума',
  better: 'улучшение',
  worse: 'потеря',
} as const

// Under a zero-effect null, swapping the two answers within a pair flips that pair's
// entire score difference. This preserves dependence between checks on the same answer.
export function noiseThreshold(differences: readonly number[], alpha: number): number {
  let distribution = new Float64Array([1])
  let radius = 0
  for (const delta of differences) {
    const size = Math.abs(delta)
    if (size === 0) continue
    const next = new Float64Array(distribution.length + size * 2)
    distribution.forEach((probability, i) => {
      next[i] += probability / 2
      next[i + size * 2] += probability / 2
    })
    distribution = next
    radius += size
  }
  let tail = 0
  for (let distance = radius; distance > 0; distance--) {
    tail += distribution[radius + distance] + distribution[radius - distance]
    if (tail > alpha) return distance
  }
  return 0
}

export function compare(
  pairs: readonly Pair[], names: readonly string[], repeats: number, identical: boolean, missingPairs: number,
  comparisons = names.length + 1,
) {
  const base = rates(pairs.map(p => p.base))
  const current = rates(pairs.map(p => p.current))
  const alpha = 0.05 / comparisons
  function measure(checks: readonly string[]) {
    let checked = 0
    let basePassed = 0
    let currentPassed = 0
    const differences = pairs.map(pair => checks.reduce((sum, check) => {
      if (typeof pair.base[check] !== 'boolean' || typeof pair.current[check] !== 'boolean') return sum
      checked++
      basePassed += Number(pair.base[check])
      currentPassed += Number(pair.current[check])
      return sum + Number(pair.current[check]) - Number(pair.base[check])
    }, 0))
    const total = differences.reduce((sum, delta) => sum + delta, 0)
    const threshold = noiseThreshold(differences, alpha)
    const verdict = identical ? VERDICT.same
      : repeats < 2 ? VERDICT.insufficient
      : missingPairs || !checked ? VERDICT.unchecked
      : Math.abs(total) <= threshold ? VERDICT.noise
      : total > 0 ? VERDICT.better : VERDICT.worse
    return {
      checked, base: checked ? basePassed / checked : null, current: checked ? currentPassed / checked : null,
      delta: checked ? total / checked : null, noise: checked ? threshold / checked : null, verdict,
    }
  }
  return {
    alpha, base, current, missingPairs, overall: measure(names),
    checks: Object.fromEntries(names.map(name => [name, measure([name])])),
  }
}
