import { readdirSync } from 'node:fs'

import { type AtRule, type Declaration, type Node, parse, type Rule } from 'postcss'
import { describe, expect, it } from 'vitest'

import { fixtureCaseStudies } from '../../src/lib/content/fixtures/case-studies'
import { allPages, distPath, loadPage, readDistFile } from './dist'

/**
 * Motion: the staggered headline entrance and transitions are CSS; scroll motion
 * (reveals, parallax, scrubbed text, smooth scrolling) is the motion script,
 * which does nothing under reduced motion (tests/motion-script.test.ts). Every CSS
 * animation and transition lives inside a prefers-reduced-motion: no-preference
 * media query, so with reduced motion turned on nothing animates.
 */
function builtCss(): string {
  const files = readdirSync(distPath('_astro'))
    .filter((f) => f.endsWith('.css'))
    .map((f) => readDistFile(`_astro/${f}`))
  const inline = allPages().flatMap(([, page]) =>
    page('style')
      .map((_, el) => page(el).text())
      .get()
  )
  return [...files, ...inline].join('\n')
}

const MOTION_PROPERTY = /^(animation|transition)(-|$)/

function insideNoPreferenceQuery(node: Node): boolean {
  for (let { parent } = node as { parent?: Node }; parent; { parent } = parent as { parent?: Node }) {
    const { type, name, params } = parent as AtRule
    if (type === 'atrule' && name === 'media' && /prefers-reduced-motion:\s*no-preference/.test(params)) return true
  }
  return false
}

describe('motion CSS', () => {
  const root = parse(builtCss())
  const motion: Declaration[] = []
  root.walkDecls(MOTION_PROPERTY, (decl) => {
    motion.push(decl)
  })

  it('animates the staggered headlines', () => {
    const selectors = motion.map((decl) => (decl.parent as Rule).selector ?? '').join(' ')
    expect(selectors).toContain('data-stagger-item')
  })

  it('only animates when the visitor has not asked for reduced motion', () => {
    const outside = motion
      .filter((decl) => !insideNoPreferenceQuery(decl))
      .map((decl) => `${(decl.parent as Rule).selector} { ${decl.toString()} }`)
    expect(outside).toEqual([])
  })

  it('never hides revealed content outside the motion query (no-support browsers see it)', () => {
    const hiding: string[] = []
    root.walkRules(/data-(reveal|stagger-item)/, (rule) => {
      if (insideNoPreferenceQuery(rule)) return
      rule.walkDecls(/^(opacity|visibility|transform|translate)$/, (decl) => {
        hiding.push(`${rule.selector} { ${decl.toString()} }`)
      })
    })
    expect(hiding).toEqual([])
  })
})

const staggerIndexes = (page: ReturnType<typeof loadPage>, scope: string) =>
  page(`${scope} [data-stagger-item]`)
    .map((_, el) => page(el).attr('style'))
    .get()

describe('staggered headlines', () => {
  it('staggers the Values on the homepage, one after another', () => {
    const page = loadPage('/')
    expect(staggerIndexes(page, '[data-values]')).toEqual(['--i: 0', '--i: 1', '--i: 2'])
  })

  const caseStudy = `/work/${fixtureCaseStudies[0]!.slug}`
  it.each(['/work', '/team', '/approach', '/contact', caseStudy, '/contact/thanks', '/404.html'])(
    '%s staggers its h1 word by word, keeping the heading text intact',
    (route) => {
      const page = loadPage(route)
      const h1 = page('h1')
      const words = h1
        .find('[data-stagger-item]')
        .map((_, el) => page(el).text())
        .get()
      expect(words.length).toBeGreaterThan(0)
      expect(words.join(' ')).toBe(h1.text().replace(/\s+/g, ' ').trim())
    }
  )
})

describe('scroll-reveal', () => {
  it('reveals each homepage section after the hero', () => {
    const page = loadPage('/')
    for (const name of ['pillars', 'featured-case-studies', 'logo-wall', 'agents', 'lets-talk']) {
      expect(page(`[data-section="${name}"] [data-reveal]`).length, name).toBeGreaterThan(0)
    }
  })

  it.each(['/work', '/team', '/approach', `/work/${fixtureCaseStudies[0]!.slug}`])(
    '%s reveals its content',
    (route) => {
      expect(loadPage(route)('main [data-reveal]').length).toBeGreaterThan(0)
    }
  )
})
