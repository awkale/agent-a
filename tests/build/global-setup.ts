import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../..', import.meta.url))

/**
 * Builds the site into dist/ from fixture content, once per `npm test` run.
 * Contentful credentials are stripped so the build proves it needs none.
 */
export default function buildSiteWithFixtures() {
  const {
    CONTENTFUL_SPACE_ID: _space,
    CONTENTFUL_ACCESS_TOKEN: _token,
    ...env
  } = process.env
  execFileSync('npx', ['astro', 'build'], {
    cwd: root,
    env: { ...env, CONTENT_SOURCE: 'fixtures' },
    stdio: 'inherit',
  })
}
