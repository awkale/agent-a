import { describe, expect, it } from 'vitest'

import { fixtureAgents } from '../../src/lib/content/fixtures/agents'
import { fixtureTestimonials } from '../../src/lib/content/fixtures/testimonials'
import { fixtureWorkedWith } from '../../src/lib/content/fixtures/worked-with'
import { APPROACH } from '../../src/site-approach'
import { loadPage } from './dist'

describe('/', () => {
  const page = loadPage('/')
  const section = (name: string) => page(`main [data-section="${name}"]`)

  it('renders the sections in order, Testimonials between the logo wall and the Agents teaser', () => {
    const order = page('main [data-section]')
      .map((_, el) => page(el).attr('data-section'))
      .get()
    expect(order).toEqual(['hero', 'pillars', 'logo-wall', 'testimonials', 'agents', 'lets-talk'])
  })

  describe('hero', () => {
    const hero = section('hero')

    it('states what Agent A is', () => {
      expect(hero.find('h1').text()).toBe('We help brands matter to people and in culture.')
    })

    it('follows the headline with the hero line, then the small-type line', () => {
      expect(
        hero
          .children()
          .find('h1, [data-hero-line], [data-hero-small]')
          .map((_, el) =>
            page(el).attr('data-hero-line') !== undefined
              ? 'A1'
              : page(el).attr('data-hero-small') !== undefined
                ? 'A2'
                : 'h1'
          )
          .get()
      ).toEqual(['h1', 'A1', 'A2'])
      expect(hero.find('[data-hero-line]').text().trim()).toBe(
        'Strategists. Creatives. Producers. One team turning cultural and consumer insight into growth.'
      )
      expect(hero.find('[data-hero-small]').text().trim()).toBe('Born in Brooklyn in 2010. Global reach.')
    })

    it('has no Values and no Photo grid', () => {
      expect(hero.find('[data-values]')).toHaveLength(0)
      expect(hero.find('[data-photo]')).toHaveLength(0)
    })
  })

  describe('pillars', () => {
    const pillars = section('pillars')

    it('numbers Research, Strategy and Execution 01, 02, 03', () => {
      const items = pillars.find('ol > li')
      expect(items).toHaveLength(3)
      expect(
        items
          .find('[data-pillar-number]')
          .map((_, el) => page(el).text().trim())
          .get()
      ).toEqual(['01', '02', '03'])
      expect(items.eq(0).find('li')).toHaveLength(0)
      expect(items.eq(2).find('li')).toHaveLength(0)
      expect(items.map((_, el) => page(el).find('h3').text().trim()).get()).toEqual([
        'Research',
        'Strategy',
        'Execution',
      ])
    })

    it('adds a one-line description under each step', () => {
      expect(
        pillars
          .find('[data-pillar-summary]')
          .map((_, el) => page(el).text().trim())
          .get()
      ).toEqual(APPROACH.map((step) => step.summary))
    })

    it('links to the approach page', () => {
      expect(pillars.find('a[href="/approach"]')).toHaveLength(1)
    })
  })

  it('has no Missions accomplished section', () => {
    expect(section('featured-case-studies')).toHaveLength(0)
    expect(page('main').text()).not.toMatch(/Missions accomplished/i)
  })

  describe('client list', () => {
    it('shows the clients as a plain text list, with no logos', () => {
      const wall = section('logo-wall')
      expect(wall.find('img')).toHaveLength(0)
      const names = wall
        .find('li')
        .map((_, el) => page(el).text().trim())
        .get()
      expect(names).toEqual(fixtureWorkedWith)
    })
  })

  describe('Testimonials (three published, so the section shows)', () => {
    const testimonials = section('testimonials')
    const quotes = testimonials.find('figure')

    it('has a heading and every published Testimonial', () => {
      expect(fixtureTestimonials).toHaveLength(3)
      expect(testimonials.find('h2').text().trim()).not.toBe('')
      expect(quotes).toHaveLength(3)
    })

    it('shows each quote with the person, their role and the Client', () => {
      quotes.each((i, el) => {
        const t = fixtureTestimonials[i]!
        expect(page(el).find('blockquote').text()).toContain(t.quote)
        const caption = page(el).find('figcaption').text()
        expect(caption).toContain(t.personName)
        expect(caption).toContain(t.personRole)
        expect(caption).toContain(t.client.name)
      })
    })

    it('links a Testimonial with a Case Study to that Case Study’s page, and only that one', () => {
      expect(fixtureTestimonials.map((t) => t.caseStudy?.slug)).toEqual(['northwind-reserve', undefined, undefined])
      const linkCounts = quotes.map((_, el) => page(el).find('a').length).get()
      expect(linkCounts).toEqual([1, 0, 0])
      expect(quotes.first().find('a').attr('href')).toBe('/work/northwind-reserve/')
    })
  })

  describe('Agents teaser', () => {
    const agents = section('agents')

    it('shows Agents by name and title, without photos, and links to the team page', () => {
      const names = agents
        .find('h3')
        .map((_, el) => page(el).text().trim())
        .get()
      expect(names).toEqual(fixtureAgents.slice(0, 4).map((a) => a.name))
      expect(agents.find('img')).toHaveLength(0)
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

  it('links "Now playing: Agent A Radio" in the footer to the Apple Music playlist', () => {
    const link = page('footer a').filter((_, el) => /Now playing: Agent A Radio/.test(page(el).text()))
    expect(link).toHaveLength(1)
    expect(link.attr('href')).toBe('https://music.apple.com/us/playlist/agent-a-radio/pl.u-vxy6Dz5tzrqz6J')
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
