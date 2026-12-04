import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import * as cheerio from 'cheerio'

/** Helpers for asserting on the fixture build in dist/ (see global-setup.ts). */

export const distDir = fileURLToPath(new URL('../../dist', import.meta.url))

export type Page = cheerio.CheerioAPI

/** Absolute path of a built file, e.g. distPath('sitemap-index.xml'). */
export function distPath(file: string): string {
  return join(distDir, file)
}

export function distFileExists(file: string): boolean {
  return existsSync(distPath(file))
}

export function readDistFile(file: string): string {
  return readFileSync(distPath(file), 'utf8')
}

/** Loads the HTML for a route, e.g. loadPage('/team') or loadPage('/404.html'). */
export function loadPage(route: string): Page {
  const file = route.endsWith('.html')
    ? route.replace(/^\//, '')
    : join(route.replace(/^\/|\/$/g, ''), 'index.html')
  return cheerio.load(readDistFile(file))
}

/** Every built HTML file, as [route-ish path, page] pairs. */
export function allPages(): Array<[string, Page]> {
  const files: string[] = []
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name)
      if (entry.isDirectory()) walk(full)
      else if (entry.name.endsWith('.html')) files.push(full)
    }
  }
  walk(distDir)
  return files.map((file) => [
    '/' + relative(distDir, file).split(sep).join('/'),
    cheerio.load(readFileSync(file, 'utf8')),
  ])
}
