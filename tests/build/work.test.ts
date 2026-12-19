import { describe, expect, it } from 'vitest'

import { fixtureCaseStudies } from '../../src/lib/content/fixtures/case-studies'
import { fixtureWorkedWith } from '../../src/lib/content/fixtures/worked-with'
import { distFileExists, loadPage, readDistFile } from './dist'

const SITE = 'https://www.agent-a-ny.com'
const [reserve, glow] = fixtureCaseStudies as [(typeof fixtureCaseStudies)[number], (typeof fixtureCaseStudies)[number]]

describe('/work', () => {
  const page = loadPage('/work')
  const cards = page('main article')

  it('keeps the spy flavour in the heading', () => {
    expect(page('h1').text()).toMatch(/missions accomplished/i)
  })

  it('repeats the homepage client list under the heading', () => {
    const names = page('[data-clients] li')
      .map((_, el) => page(el).text().trim())
      .get()
    expect(names).toEqual(fixtureWorkedWith)
  })

  it('opens with the intro under the heading, then a lead-in line above the grid', () => {
    expect(page('[data-work-intro]').text().trim()).toMatch(/^We’ve been at this since 2010, and/)
    expect(page('[data-work-lead-in]').text().trim()).toBe('Dive deeper into our work below.')
  })

  it('lists only the featured Case Study cards, in sort order', () => {
    const titles = cards.map((_, el) => page(el).find('h2').text().trim()).get()
    expect(titles).toEqual(['Launching Northwind Reserve', 'Northwind Spritz'])
  })

  it('shows every card at the same size, with the result where there is one', () => {
    expect(page('[data-lead-card]')).toHaveLength(0)
    expect(cards.filter('.md\\:col-span-2')).toHaveLength(0)
    expect(cards.first().find('[data-result]').text().trim()).toBe(reserve.result)
    expect(cards.last().find('[data-result]')).toHaveLength(0)
  })

  it('gives every card link a name', () => {
    cards.each((_, el) => expect(page(el).find('h2 a').text().trim()).not.toBe(''))
  })

  it('shows Client, title and capabilities on each card, linking to the Case Study', () => {
    const first = cards.first()
    expect(first.text()).toContain('Northwind Spirits')
    const capabilities = first
      .find('[data-capabilities] li')
      .map((_, el) => page(el).text().trim())
      .get()
    expect(capabilities).toEqual(['Brand Strategy', 'Innovation', 'Packaging'])
    expect(first.find('a').attr('href')).toBe('/work/northwind-reserve/')
  })

  it('shows the hero image on cards that have one, and nothing for a video hero', () => {
    const imageCounts = cards.map((_, el) => page(el).find('img').length).get()
    expect(imageCounts).toEqual([1, 0])
    expect(cards.find('video')).toHaveLength(0)
  })

  it("ends with a Let's talk call to action to the contact page", () => {
    const cta = page('main a').last()
    expect(cta.text()).toMatch(/let['’]s talk/i)
    expect(cta.attr('href')).toBe('/contact')
  })
})

describe('/work/<slug>', () => {
  it('generates one page per Case Study', () => {
    for (const slug of ['northwind-reserve', 'acme-glow', 'northwind-spritz']) {
      expect(distFileExists(`work/${slug}/index.html`), slug).toBe(true)
    }
  })

  it('lists every Case Study page in the sitemap', () => {
    expect(readDistFile('sitemap-0.xml')).toContain(`<loc>${SITE}/work/acme-glow/</loc>`)
  })

  describe('a Case Study with a body', () => {
    const page = loadPage('/work/northwind-reserve')

    it('shows title, Client, summary and capabilities', () => {
      expect(page('h1').text().trim()).toBe('Launching Northwind Reserve')
      const main = page('main').text()
      expect(main).toContain('Northwind Spirits')
      expect(main).toContain(reserve.summary)
      const capabilities = page('main [data-capabilities] li')
        .map((_, el) => page(el).text().trim())
        .get()
      expect(capabilities).toEqual(['Brand Strategy', 'Innovation', 'Packaging'])
    })

    it('renders the rich-text body: headings, lists, embedded media and links', () => {
      const body = page('[data-case-study-body]')
      expect(
        body
          .find('h2')
          .map((_, el) => page(el).text().trim())
          .get()
      ).toEqual(['The challenge', 'Our approach', 'The outcome'])
      expect(body.find('ol > li')).toHaveLength(2)
      expect(body.find('strong').text()).toContain('Sold out in its first month.')
      expect(body.find('a[href="https://example.com/northwind-press"]').text()).toBe('Read the press coverage')
      expect(body.find('img').attr('alt')).toBe('Northwind Reserve bottle on the bar')
    })

    it('shows the hero image', () => {
      const hero = page('[data-hero] img')
      expect(hero.attr('alt')).toBe('Northwind Reserve hero shot')
      expect(hero.attr('loading')).not.toBe('lazy')
    })

    it('shows a gallery of responsive images and playable video', () => {
      const gallery = page('[data-gallery]')
      const images = gallery.find('img')
      expect(images).toHaveLength(2)
      images.each((_, el) => {
        const img = page(el)
        expect(img.attr('srcset')).toBeTruthy()
        expect(img.attr('sizes')).toBeTruthy()
        expect(img.attr('width')).toBeTruthy()
        expect(img.attr('height')).toBeTruthy()
        expect(img.attr('loading')).toBe('lazy')
        expect(img.attr('decoding')).toBe('async')
      })
      const video = gallery.find('video')
      expect(video).toHaveLength(1)
      expect(video.attr('controls')).toBeDefined()
      expect(video.attr('playsinline')).toBeDefined()
      expect(video.attr('aria-label')).toBe('Northwind Reserve launch film')
      // The #t fragment makes browsers (iOS Safari included) show an early frame as the poster.
      expect(video.find('source').attr('src')).toBe(
        'https://videos.ctfassets.net/fixture/northwind-launch-film.mp4#t=0.1'
      )
      expect(video.find('source').attr('type')).toBe('video/mp4')
      // The fallback link for browsers that can't play it goes to the plain file.
      expect(video.find('a').attr('href')).toBe('https://videos.ctfassets.net/fixture/northwind-launch-film.mp4')
    })

    it('uses the hero image as the Open Graph and Twitter image', () => {
      const heroUrl = (reserve.heroMedia as { image: { url: string } }).image.url
      expect(page('meta[property="og:image"]').attr('content')).toBe(heroUrl)
      expect(page('meta[name="twitter:image"]').attr('content')).toBe(heroUrl)
    })

    it('uses the summary as the page description', () => {
      expect(page('meta[name="description"]').attr('content')).toBe(reserve.summary)
    })

    it('links to the next Case Study', () => {
      const next = page('[data-next-case-study]')
      expect(next.attr('href')).toBe('/work/northwind-spritz/')
      expect(next.text()).toContain('Northwind Spritz')
    })

    it("has a Let's talk call to action to the contact page", () => {
      const cta = page('main a').filter((_, el) => /let['’]s talk/i.test(page(el).text()))
      expect(cta).toHaveLength(1)
      expect(cta.attr('href')).toBe('/contact')
    })
  })

  describe('a Case Study with no body', () => {
    const page = loadPage('/work/acme-glow')

    it('links next to the first featured Case Study', () => {
      expect(page('[data-next-case-study]').attr('href')).toBe('/work/northwind-reserve/')
    })

    it('still renders its summary and gallery', () => {
      expect(page('[data-case-study-body]')).toHaveLength(0)
      expect(page('main').text()).toContain(glow.summary)
      expect(page('[data-gallery] img')).toHaveLength(2)
    })
  })

  describe('the last Case Study', () => {
    const page = loadPage('/work/northwind-spritz')

    it('links next to the first Case Study, wrapping around', () => {
      expect(page('[data-next-case-study]').attr('href')).toBe('/work/northwind-reserve/')
    })

    it('plays its video hero media', () => {
      const video = page('[data-hero] video')
      expect(video).toHaveLength(1)
      expect(video.attr('aria-label')).toBe('Northwind Reserve launch film')
      expect(video.attr('controls')).toBeDefined()
    })

    it('falls back to the default Open Graph image when the hero media is a video', () => {
      expect(page('meta[property="og:image"]').attr('content')).toBe(`${SITE}/images/og-default.png`)
    })
  })
})
