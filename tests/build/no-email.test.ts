import { readFileSync, readdirSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'
import { distDir } from './dist'

// The studio inbox is set only in Netlify's form notification settings. No
// address on the studio's domain, and no mailto: link, may ship in the site.
const STUDIO_ADDRESS = /[\w.+-]+@(?:www\.)?agent-a-ny\.com/i

const TEXT_FILE =
  /\.(html|js|mjs|css|xml|txt|json|webmanifest)$|^_(redirects|headers)$/

function builtTextFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) return builtTextFiles(full)
    return TEXT_FILE.test(entry.name) ? [full] : []
  })
}

describe('built output', () => {
  const files = builtTextFiles(distDir).map(
    (file) => [relative(distDir, file), readFileSync(file, 'utf8')] as const
  )

  it('includes the built pages', () => {
    expect(files.map(([file]) => file)).toContain('contact/index.html')
  })

  it.each(files)('%s has no mailto: link', (_, text) => {
    expect(text).not.toMatch(/mailto:/i)
  })

  it.each(files)('%s has no studio email address', (_, text) => {
    expect(text).not.toMatch(STUDIO_ADDRESS)
  })
})
