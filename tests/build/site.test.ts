import { describe, expect, it } from 'vitest'

import { allPages, distFileExists, loadPage, readDistFile } from './dist'

const SITE = 'https://www.agent-a-ny.com'
const NAV_LABELS = ['Work', 'Team', 'Approach', 'Contact']

describe('every page', () => {
  const pages = allPages()

  it('builds the home, team and 404 pages', () => {
    const routes = pages.map(([route]) => route)
    expect(routes).toEqual(expect.arrayContaining(['/index.html', '/team/index.html', '/404.html']))
  })

  it.each(pages)('%s has title, description, canonical, Open Graph and Twitter tags', (_, page) => {
    expect(page('head title').text().trim()).not.toBe('')
    expect(page('meta[name="description"]').attr('content')).toBeTruthy()
    expect(page('link[rel="canonical"]').attr('href')).toMatch(new RegExp(`^${SITE}/`))
    for (const property of ['og:title', 'og:description', 'og:url', 'og:image']) {
      expect(page(`meta[property="${property}"]`).attr('content'), property).toBeTruthy()
    }
    for (const name of ['twitter:card', 'twitter:title', 'twitter:image']) {
      expect(page(`meta[name="${name}"]`).attr('content'), name).toBeTruthy()
    }
  })

  it.each(pages)('%s has the nav and footer', (_, page) => {
    const navLabels = page('header nav a')
      .map((_, el) => page(el).text().trim())
      .get()
    expect(navLabels).toEqual(expect.arrayContaining(NAV_LABELS))
    expect(page('footer').length).toBe(1)
  })

  it.each(pages)('%s loads the GA4 tag', (_, page) => {
    expect(page('script[src*="googletagmanager.com/gtag/js?id=G-6XMGKXDJC9"]').length).toBe(1)
  })

  // Decorative images are marked explicitly: alt="" plus role="presentation" or aria-hidden="true".
  it.each(pages)('%s gives every image an alt attribute, non-empty unless marked decorative', (_, page) => {
    page('img').each((_, el) => {
      const img = page(el)
      const alt = img.attr('alt')
      expect(alt, page.html(el)).toBeDefined()
      const decorative = img.attr('role') === 'presentation' || img.attr('aria-hidden') === 'true'
      if (!decorative) expect(alt?.trim(), page.html(el)).toBeTruthy()
    })
  })

  it.each(pages)('%s starts with a skip link to the main content', (_, page) => {
    const first = page('body a').first()
    expect(first.text().trim()).toMatch(/skip to (main )?content/i)
    const target = first.attr('href')?.replace(/^#/, '')
    expect(target).toBeTruthy()
    expect(page(`main#${target}`).length).toBe(1)
  })

  it('renders every Photo with non-empty alt text', () => {
    const photoImages = pages.flatMap(([route, page]) =>
      page('[data-photo] img')
        .map((_, el) => ({ route, alt: page(el).attr('alt')?.trim() }))
        .get()
    )
    expect(photoImages.length).toBeGreaterThan(0)
    photoImages.forEach(({ route, alt }) => expect(alt, route).toBeTruthy())
  })
})

describe('canonical URLs', () => {
  // Directory-style builds (dist/team/index.html) are served at /team/, as listed in the sitemap.
  it('point at the page itself, matching the sitemap URL', () => {
    expect(loadPage('/team')('link[rel="canonical"]').attr('href')).toBe(`${SITE}/team/`)
    expect(readDistFile('sitemap-0.xml')).toContain(`<loc>${SITE}/team/</loc>`)
  })
})

describe('sitemap', () => {
  it('lists /team and leaves out the 404 page', () => {
    expect(distFileExists('sitemap-index.xml')).toBe(true)
    const sitemap = readDistFile('sitemap-0.xml')
    expect(sitemap).toContain(`${SITE}/team`)
    expect(sitemap).not.toContain('404')
  })
})
