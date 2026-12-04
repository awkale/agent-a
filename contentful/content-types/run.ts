/**
 * Runs the content type migration scripts in this folder, in order, with contentful-migration.
 * Run through bun (`bun run contentful:types`) so .env is loaded.
 *
 *   bun run contentful:types              all scripts (0001 onwards)
 *   bun run contentful:types --from 0005  only scripts numbered 0005 and up
 *
 * contentful-migration shows each plan and asks before applying it.
 */
import { spawnSync } from 'node:child_process'
import { readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const DIR = fileURLToPath(new URL('.', import.meta.url))

const { CONTENTFUL_SPACE_ID: spaceId, CONTENTFUL_MANAGEMENT_TOKEN: token } = process.env
const environment = process.env.CONTENTFUL_ENVIRONMENT || 'master'
if (!spaceId || !token) {
  console.error(
    'Set CONTENTFUL_SPACE_ID and CONTENTFUL_MANAGEMENT_TOKEN (in .env or the shell). See contentful/README.md.'
  )
  process.exit(1)
}

const fromIndex = process.argv.indexOf('--from')
const from = fromIndex === -1 ? '' : (process.argv[fromIndex + 1] ?? '')
const scripts = readdirSync(DIR)
  .filter((f) => /^\d{4}-.*\.cjs$/.test(f) && f >= from)
  .sort()

for (const script of scripts) {
  console.log(`\n== ${script} (space ${spaceId}, environment ${environment})`)
  const result = spawnSync(
    'bunx',
    [
      'contentful-migration',
      '--space-id',
      spaceId,
      '--environment-id',
      environment,
      '--access-token',
      token,
      `${DIR}${script}`,
    ],
    { stdio: 'inherit' }
  )
  if (result.status !== 0) {
    console.error(`\n${script} did not complete; stopping. Later scripts were not run.`)
    process.exit(result.status ?? 1)
  }
}
