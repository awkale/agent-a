import { readFileSync, readdirSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const srcDir = fileURLToPath(new URL('../src', import.meta.url))
const CONTENTFUL_ADAPTER = 'lib/content/contentful.ts'

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) return sourceFiles(full)
    return /\.(astro|ts|tsx|js|mjs)$/.test(entry.name) ? [full] : []
  })
}

describe('content module boundary', () => {
  it('only the content module imports the Contentful SDK', () => {
    const importers = sourceFiles(srcDir)
      .filter((file) =>
        /from\s+['"]contentful['"]|import\(\s*['"]contentful['"]\s*\)/.test(
          readFileSync(file, 'utf8')
        )
      )
      .map((file) => relative(srcDir, file).split(sep).join('/'))
    expect(importers).toEqual([CONTENTFUL_ADAPTER])
  })
})
