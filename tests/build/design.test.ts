import { describe, expect, it } from 'vitest'

import { NAV_LINKS } from '../../src/site'
import { allPages, loadPage } from './dist'

/**
 * The design system on built pages: colour bands (themes), the large red footer,
 * and the hooks the motion script uses (parallax, reveals).
 */
const THEMES = ['paper', 'stone', 'ink', 'red']

describe('colour bands', () => {
  const pages = allPages()

  it.each(pages)('%s builds its main content from themed bands', (_, page) => {
    const bands = page('main [data-theme]')
    expect(bands.length).toBeGreaterThan(0)
    bands.each((_, el) => {
      expect(THEMES).toContain(page(el).attr('data-theme'))
    })
  })

  it('uses more than one colour on the homepage', () => {
    const page = loadPage('/')
    const themes = new Set(
      page('main [data-theme]')
        .map((_, el) => page(el).attr('data-theme'))
        .get()
    )
    expect(themes.size).toBeGreaterThanOrEqual(3)
  })

  it('alternates colours between the Pillars on the approach page', () => {
    const page = loadPage('/approach')
    const themes = page('main [data-pillar]')
      .map((_, el) => page(el).attr('data-theme'))
      .get()
    expect(themes.length).toBeGreaterThan(1)
    themes.slice(1).forEach((theme, i) => expect(theme).not.toBe(themes[i]))
  })
})

describe('footer', () => {
  const page = loadPage('/')
  const footer = page('footer')

  it('is a red band', () => {
    expect(footer.attr('data-theme')).toBe('red')
  })

  it('has large nav links to every section', () => {
    const hrefs = footer
      .find('nav[aria-label="Footer"] a')
      .map((_, el) => page(el).attr('href'))
      .get()
    expect(hrefs).toEqual(expect.arrayContaining(NAV_LINKS.map(({ href }) => href)))
  })

  it('links to LinkedIn in a new tab, saying so', () => {
    const link = footer.find('a[href*="linkedin.com"]')
    expect(link.attr('target')).toBe('_blank')
    expect(link.attr('rel')).toContain('noopener')
    expect(link.text()).toMatch(/opens in a new tab/i)
  })

  it('embeds the Agent A Radio playlist, lazily and with a title', () => {
    const iframe = footer.find('iframe[src*="embed.music.apple.com"]')
    expect(iframe.attr('title')).toMatch(/Agent A Radio/)
    expect(iframe.attr('loading')).toBe('lazy')
  })

  it('ends with the giant Agent A wordmark', () => {
    const wordmark = footer.find('[data-wordmark]')
    expect(wordmark.attr('role')).toBe('img')
    expect(wordmark.attr('aria-label')).toBe('Agent A')
  })
})

describe('motion hooks', () => {
  it('loads the motion script on every page', () => {
    for (const [, page] of allPages()) {
      expect(page('script[type="module"]').length).toBeGreaterThan(0)
    }
  })

  it('gives the homepage section breaks a parallax photo', () => {
    const page = loadPage('/')
    expect(page('[data-photo-break] [data-parallax]').length).toBeGreaterThan(0)
  })

  it('reads the homepage statement word by word as you scroll', () => {
    const page = loadPage('/')
    expect(page('[data-section="statement"] [data-scrub-text]').text().trim().length).toBeGreaterThan(0)
  })
})

describe('/team photos', () => {
  it('shows studio Photos of the Agents at work', () => {
    const page = loadPage('/team')
    const photos = page('main [data-studio-photos] [data-photo]')
    expect(photos.length).toBeGreaterThan(0)
    photos.each((_, el) => expect(page(el).attr('data-photo-kind')).toBe('studio'))
  })
})
