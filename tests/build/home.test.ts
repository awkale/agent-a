import { describe, expect, it } from 'vitest'

import { fixtureAgents } from '../../src/lib/content/fixtures/agents'
import { fixtureCaseStudies } from '../../src/lib/content/fixtures/case-studies'
import { fixtureClients } from '../../src/lib/content/fixtures/clients'
import { fixturePillars } from '../../src/lib/content/fixtures/pillars'
import { loadPage } from './dist'

describe('/', () => {
  const page = loadPage('/')
  const section = (name: string) => page(`main [data-section="${name}"]`)

  it('renders the sections in order, leaving room for Testimonials after the logo wall', () => {
    const order = page('main [data-section]')
      .map((_, el) => page(el).attr('data-section'))
      .get()
    expect(order).toEqual(['hero', 'pillars', 'featured-case-studies', 'logo-wall', 'agents', 'lets-talk'])
  })

  describe('hero', () => {
    const hero = section('hero')

    it('states what Agent A is', () => {
      expect(hero.find('h1').text()).toMatch(/Brooklyn-based brand and innovation studio/)
    })

    it('sets the Values large: Truth, Ideas, Courage', () => {
      const values = hero
        .find('[data-values] li')
        .map((_, el) => page(el).text().trim())
        .get()
      expect(values).toEqual(['Truth', 'Ideas', 'Courage'])
    })

    it('shows a grid of Photos in the shared treatment, the first loaded eagerly', () => {
      const photos = hero.find('[data-photo]')
      expect(photos.length).toBeGreaterThanOrEqual(2)
      expect(photos.first().find('img').attr('loading')).toBe('eager')
    })
  })

  describe('pillars', () => {
    const pillars = section('pillars')

    it('numbers each Pillar 01, 02, 03… with its name and description', () => {
      const items = pillars.find('li')
      expect(items).toHaveLength(fixturePillars.length)
      expect(
        items
          .find('[data-pillar-number]')
          .map((_, el) => page(el).text().trim())
          .get()
      ).toEqual(['01', '02', '03', '04'])
      items.each((i, el) => {
        expect(page(el).text()).toContain(fixturePillars[i]!.name)
        expect(page(el).text()).toContain(fixturePillars[i]!.description)
      })
    })

    it('links to the approach page', () => {
      expect(pillars.find('a[href="/approach"]')).toHaveLength(1)
    })
  })

  describe('featured Case Studies', () => {
    const featured = section('featured-case-studies')

    it('shows only featured Case Studies, in sort order, linking to their pages', () => {
      const links = featured
        .find('article h3 a')
        .map((_, el) => ({ title: page(el).text().trim(), href: page(el).attr('href') }))
        .get()
      expect(links).toEqual([
        { title: 'Launching Northwind Reserve', href: '/work/northwind-reserve/' },
        { title: 'Northwind Spritz', href: '/work/northwind-spritz/' },
      ])
      // The fixtures include a Case Study that is not featured, between the two.
      expect(fixtureCaseStudies.filter((c) => !c.featured).map((c) => c.title)).toContain('Acme Glow skincare line')
    })

    it('shows the Client on each card', () => {
      expect(featured.find('article').first().text()).toContain('Northwind Spirits')
    })

    it('links to all work', () => {
      expect(featured.find('a[href="/work"]')).toHaveLength(1)
    })
  })

  describe('logo wall', () => {
    it('shows only Clients set to show on the logo wall that have a logo, alt text being the Client name', () => {
      const alts = section('logo-wall')
        .find('img')
        .map((_, el) => page(el).attr('alt'))
        .get()
      expect(alts).toEqual(['Globex Coffee', 'Northwind Spirits'])
      // The fixtures include a Client not on the wall and one on the wall without a logo.
      expect(fixtureClients.acme.showOnLogoWall).toBe(false)
      expect(fixtureClients.initech.showOnLogoWall).toBe(true)
      expect(fixtureClients.initech.logo).toBeUndefined()
    })
  })

  describe('Agents teaser', () => {
    const agents = section('agents')

    it('shows Agents with their headshots and links to the team page', () => {
      const names = agents
        .find('h3')
        .map((_, el) => page(el).text().trim())
        .get()
      expect(names).toEqual(fixtureAgents.slice(0, 4).map((a) => a.name))
      expect(agents.find('a[href="/team"]')).toHaveLength(1)
    })
  })

  describe("Let's talk", () => {
    const letsTalk = section('lets-talk')

    it('links to the contact page with a Photo', () => {
      const cta = letsTalk.find('a').filter((_, el) => /let['’]s talk/i.test(page(el).text()))
      expect(cta).toHaveLength(1)
      expect(cta.attr('href')).toBe('/contact')
      expect(letsTalk.find('[data-photo]')).toHaveLength(1)
    })
  })

  it('places Photo section breaks between blocks', () => {
    expect(page('main [data-photo-break] [data-photo]').length).toBeGreaterThanOrEqual(1)
  })

  it('never repeats a Photo on the page', () => {
    const alts = page('main [data-photo] img')
      .map((_, el) => page(el).attr('alt'))
      .get()
    expect(new Set(alts).size).toBe(alts.length)
  })
})
