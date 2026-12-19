import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { parse } from 'smol-toml'
import { describe, expect, it } from 'vitest'

type NetlifyConfig = {
  redirects?: Array<{ from: string; to: string; status?: number }>
  headers?: Array<{ for: string; values: Record<string, string> }>
}

const config = parse(readFileSync(resolve(__dirname, '../../netlify.toml'), 'utf8')) as NetlifyConfig

describe('legacy Gatsby URLs', () => {
  it.each([
    ['/what-we-do', '/approach/'],
    ['/agents', '/team/'],
  ])('%s redirects permanently to %s', (from, to) => {
    for (const path of [from, `${from}/`]) {
      const rule = config.redirects?.find((r) => r.from === path)
      expect(rule, path).toEqual({ from: path, to, status: 301 })
    }
  })
})

describe('renamed Case Study URLs', () => {
  it.each([
    ['/work/sev-laser-insights-strategy', '/work/sev-skin-insights-strategy/'],
    ['/work/suntory-global-spirits-insights-strategy', '/work/jim-beam-insights-strategy/'],
  ])('%s redirects permanently to %s', (from, to) => {
    for (const path of [from, `${from}/`]) {
      const rule = config.redirects?.find((r) => r.from === path)
      expect(rule, path).toEqual({ from: path, to, status: 301 })
    }
  })
})

describe('response headers', () => {
  it('sends baseline security headers on every page', () => {
    const all = config.headers?.find((h) => h.for === '/*')
    expect(all?.values).toMatchObject({ 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY' })
  })

  it.each(['/_astro/*', '/fonts/*'])('caches %s as immutable', (path) => {
    const rule = config.headers?.find((h) => h.for === path)
    expect(rule?.values['Cache-Control']).toContain('immutable')
  })
})
