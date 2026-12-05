import { experimental_AstroContainer as AstroContainer } from 'astro/container'
import * as cheerio from 'cheerio'
import { beforeAll, describe, expect, it, vi } from 'vitest'

import { fixtureSource } from '../../src/lib/content/fixtures'
import { fixtureTestimonials } from '../../src/lib/content/fixtures/testimonials'
import HomePage from '../../src/pages/index.astro'

/**
 * The homepage's Testimonials display rule: the section appears only once at
 * least three Testimonials are published. The fixture build (home.test.ts) has
 * three; here the real homepage is rendered from fixture content with fewer.
 */
let container: AstroContainer

beforeAll(async () => {
  process.env.CONTENT_SOURCE = 'fixtures'
  container = await AstroContainer.create()
})

async function renderHomeWith(testimonialCount: number) {
  vi.spyOn(fixtureSource, 'getTestimonials').mockResolvedValue(fixtureTestimonials.slice(0, testimonialCount))
  const $ = cheerio.load(await container.renderToString(HomePage))
  return {
    sections: $('main [data-section]')
      .map((_, el) => $(el).attr('data-section'))
      .get(),
    html: $('main').html() ?? '',
    quotes: $('main [data-section="testimonials"] figure').length,
  }
}

describe('homepage Testimonials rule', () => {
  it.each([0, 2])('with %i published Testimonials, leaves the section out entirely', async (count) => {
    const home = await renderHomeWith(count)
    expect(home.sections).toEqual([
      'hero',
      'statement',
      'pillars',
      'featured-case-studies',
      'logo-wall',
      'agents',
      'lets-talk',
    ])
    expect(home.html).not.toMatch(/testimonials-heading|In their words/)
    for (const t of fixtureTestimonials.slice(0, count)) expect(home.html).not.toContain(t.personName)
  })

  it('with 3 published Testimonials, shows all of them between the logo wall and the Agents teaser', async () => {
    const home = await renderHomeWith(3)
    expect(home.sections.slice(4, 7)).toEqual(['logo-wall', 'testimonials', 'agents'])
    expect(home.quotes).toBe(3)
  })
})
