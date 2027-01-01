import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const css = readFileSync(join(__dirname, '..', 'themes', 'academy.css'), 'utf8')
const tokens = new Map([...css.matchAll(/^\s*(--[\w-]+):\s*([^;]+);/gm)].map(
  ([, name, value]) => [name, value.trim().toLowerCase()],
))

function color(token: string, seen = new Set<string>()): string {
  const value = tokens.get(token)
  if (!value || seen.has(token)) throw new Error(`Missing or circular color token: ${token}`)
  const alias = /^var\((--[\w-]+)\)$/.exec(value)
  if (alias) return color(alias[1], new Set([...seen, token]))
  if (!/^#[\da-f]{6}$/.test(value)) throw new Error(`Expected an opaque color for ${token}, got ${value}`)
  return value
}

function luminance(hex: string): number {
  const [red, green, blue] = [1, 3, 5].map((offset) => {
    const srgb = parseInt(hex.slice(offset, offset + 2), 16) / 255
    return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue
}

const lightGround = ['--bg-primary', '--bg-surface', '--bg-surface-muted', '--bg-band', '--accent-wash']
const lightText = ['--text-primary', '--text-body', '--text-secondary', '--text-muted', '--accent-ink', '--accent']
const darkGround = ['--bg-invert', '--dawn-indigo', '--dawn-violet']
const darkText = ['--text-on-invert', '--text-on-invert-soft', '--text-on-invert-faint', '--dawn-yellow']

const pairs = [
  ...lightGround.flatMap((ground) => lightText.map((text) => [text, ground])),
  ...['--bg-primary', '--bg-surface'].map((ground) => ['--crit', ground]),
  ...darkGround.flatMap((ground) => darkText.map((text) => [text, ground])),
  ...['--button-light-bg', '--button-light-hover'].map((ground) => ['--button-light-text', ground]),
  ...['--button-dark-bg', '--button-dark-hover'].map((ground) => ['--button-dark-text', ground]),
  ...['--dawn-glow', '--dawn-apricot', '--dawn-white'].map((ground) => ['--dawn-night', ground]),
  ['--care-text', '--bg-invert'],
  ['--care-text', '--care-field-bg'],
  ['--care-error', '--bg-invert'],
]

describe('Dawn contrast', () => {
  it('every text token meets AA on its ground', () => {
    const textTokens = [...tokens.keys()].filter((token) => /^--text-(?!xs$|sm$|base$|lg$|xl$)/.test(token))
    expect(new Set([...lightText, ...darkText].filter((token) => token.startsWith('--text-'))))
      .toEqual(new Set(textTokens))

    for (const [text, ground] of pairs) {
      const levels = [luminance(color(text)), luminance(color(ground))]
      const contrast = (Math.max(...levels) + 0.05) / (Math.min(...levels) + 0.05)
      expect(contrast, `${text} on ${ground}`).toBeGreaterThanOrEqual(4.5)
    }
  })

  it('yellow and apricot are never text on a light ground', () => {
    expect(color('--dawn-yellow')).toBe('#ffd66b')
    expect(color('--dawn-apricot')).toBe('#f6a76c')
    const warmAccents = [color('--dawn-yellow'), color('--dawn-apricot')]
    for (const token of [...lightText, '--crit', '--button-dark-text']) {
      expect(warmAccents, token).not.toContain(color(token))
    }
  })
})
