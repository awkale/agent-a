import { describe, expect, it } from 'vitest'

import { readDistFile } from './dist'

/** Parses Netlify's _redirects format into [from, to, status] rules. */
function netlifyRedirects(): Array<[string, string, string]> {
  return readDistFile('_redirects')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#'))
    .map((line) => {
      const [from = '', to = '', status = '301'] = line.split(/\s+/)
      return [from, to, status]
    })
}

describe('legacy Gatsby URLs', () => {
  it.each([
    ['/what-we-do', '/approach/'],
    ['/agents', '/team/'],
  ])('%s redirects permanently to %s', (from, to) => {
    const rules = netlifyRedirects()
    for (const path of [from, `${from}/`]) {
      const rule = rules.find(([source]) => source === path)
      expect(rule, path).toEqual([path, to, '301'])
    }
  })
})
