import axe from 'axe-core'
import { JSDOM, VirtualConsole } from 'jsdom'
import { describe, expect, it } from 'vitest'

import { fixtureCaseStudies } from '../../src/lib/content/fixtures/case-studies'
import { allPages, readDistFile } from './dist'

/**
 * Automated accessibility check: axe-core over every built page, in jsdom.
 *
 * jsdom has no layout engine, so axe cannot measure colour contrast there. The
 * `color-contrast` rule is switched off here and contrast is covered by
 * contrast.test.ts instead (theme colour pairs + where brand red may appear).
 */
const SITE = 'https://www.agent-a-ny.com'
const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']

const caseStudyRoute = `/work/${fixtureCaseStudies[0]!.slug}/index.html`
const REQUIRED_ROUTES = [
  '/index.html',
  '/work/index.html',
  caseStudyRoute,
  '/approach/index.html',
  '/team/index.html',
  '/contact/index.html',
  '/404.html',
]

async function axeViolations(route: string) {
  const file = route.replace(/^\//, '')
  const dom = new JSDOM(readDistFile(file), {
    url: `${SITE}${route.replace(/index\.html$/, '')}`,
    runScripts: 'outside-only',
    // Silences jsdom's "not implemented" notices (e.g. canvas), which axe probes for.
    virtualConsole: new VirtualConsole(),
  })
  try {
    dom.window.eval(axe.source)
    const windowAxe = (dom.window as unknown as { axe: typeof axe }).axe
    const results = await windowAxe.run(dom.window.document, {
      runOnly: { type: 'tag', values: AXE_TAGS },
      rules: { 'color-contrast': { enabled: false } },
    })
    return results.violations.map(
      (v) => `${v.id}: ${v.help}\n${v.nodes.map((n) => `  - ${n.target.join(' ')}`).join('\n')}`
    )
  } finally {
    dom.window.close()
  }
}

describe('automated accessibility check (axe)', () => {
  const routes = allPages().map(([route]) => route)

  it('covers the pages the redesign requires', () => {
    expect(routes).toEqual(expect.arrayContaining(REQUIRED_ROUTES))
  })

  it.each(routes)('%s has no axe violations', async (route) => {
    expect(await axeViolations(route)).toEqual([])
  })
})
