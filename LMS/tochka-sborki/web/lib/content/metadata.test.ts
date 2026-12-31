import { describe, expect, it, vi } from 'vitest'
import fs from 'node:fs'
import { getModuleMeta, getUnitContent } from '../content'

describe('content readers report all invalid fields together', () => {
  it('rejects malformed module metadata with the file and field paths', () => {
    const exists = vi.spyOn(fs, 'existsSync').mockReturnValue(true)
    const read = vi.spyOn(fs, 'readFileSync').mockReturnValue(
      JSON.stringify({ module: '1', title: '', duration: false, level: -1, units: [{ slug: 1 }] }),
    )
    try {
      expect(() => getModuleMeta('01-example')).toThrow(
        /_meta\.json(?=[\s\S]*\bmodule\b)(?=[\s\S]*\bdescription\b)(?=[\s\S]*\bduration\b)(?=[\s\S]*\blevel\b)(?=[\s\S]*units\[0\]\.slug)(?=[\s\S]*units\[0\]\.title)/,
      )
    } finally {
      read.mockRestore()
      exists.mockRestore()
    }
  })

  it('rejects malformed unit frontmatter with the file and field paths', () => {
    const exists = vi.spyOn(fs, 'existsSync').mockReturnValue(true)
    const read = vi.spyOn(fs, 'readFileSync').mockReturnValue(
      '---\ntitle: ""\nmodule: -1\nunit: "2"\nduration: false\n---\nBody',
    )
    try {
      expect(() => getUnitContent('01-example', 'u2-example')).toThrow(
        /u2-example\.mdx(?=[\s\S]*\btitle\b)(?=[\s\S]*\bmodule\b)(?=[\s\S]*\bunit\b)(?=[\s\S]*\bduration\b)/,
      )
    } finally {
      read.mockRestore()
      exists.mockRestore()
    }
  })
})
