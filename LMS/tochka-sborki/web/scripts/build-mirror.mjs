import { spawnSync } from 'node:child_process'

const npm = process.env.npm_execpath
if (!npm) {
  console.error('Run this script with npm run build:mirror')
  process.exit(1)
}

const build = spawnSync(process.execPath, [npm, 'run', 'build'], {
  env: { ...process.env, COURSE_MIRROR: '1', COURSE_BASE_PATH: '/ts-gitbook' },
  stdio: 'inherit',
})
if (build.error) console.error(build.error.message)
process.exitCode = build.status ?? 1
