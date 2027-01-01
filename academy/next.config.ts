import { resolve } from 'node:path'
import type { NextConfig } from 'next'

const config: NextConfig = {
  output: 'export',
  // The academy imports the shared course registry from the repository root.
  turbopack: { root: resolve(__dirname, '..') },
  trailingSlash: true,
  images: { unoptimized: true },
}

export default config
