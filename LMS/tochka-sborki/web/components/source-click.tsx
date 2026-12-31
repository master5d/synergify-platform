'use client'

import type { MouseEvent, ReactNode } from 'react'

export function SourceClick({ file, editor, attribute, children }: { file: string; editor: string; attribute: string; children: ReactNode }) {
  function open(event: MouseEvent<HTMLDivElement>) {
    if (!event.altKey || !(event.target instanceof Element)) return
    const source = event.target.closest(`[${attribute}]`)?.getAttribute(attribute)
    if (!source?.startsWith(file + ':')) return
    const line = source.slice(file.length + 1)
    if (!/^[1-9]\d*$/.test(line)) return
    event.preventDefault()
    event.stopPropagation()
    window.location.assign(`${editor}:${line}`)
  }

  return <div style={{ display: 'contents' }} onClickCapture={open}>{children}</div>
}
