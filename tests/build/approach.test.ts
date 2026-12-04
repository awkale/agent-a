import { describe, expect, it } from 'vitest'
import { fixturePillars } from '../../src/lib/content/fixtures/pillars'
import { loadPage } from './dist'

describe('/approach', () => {
  const page = loadPage('/approach')
  const pillars = page('main ol > li')

  it('shows every Pillar with its name and description, in content order', () => {
    expect(pillars).toHaveLength(fixturePillars.length)
    pillars.each((i, el) => {
      const pillar = fixturePillars[i]!
      expect(page(el).find('h2').text().trim()).toBe(pillar.name)
      expect(page(el).text()).toContain(pillar.description)
    })
  })

  it('numbers the Pillars 01, 02, 03…', () => {
    const numbers = pillars
      .map((_, el) => page(el).find('[data-pillar-number]').text().trim())
      .get()
    expect(numbers).toEqual(['01', '02', '03', '04'])
  })

  it('shows a header Photo for each Pillar that has one, and none otherwise', () => {
    pillars.each((i, el) => {
      const pillar = fixturePillars[i]!
      const photos = page(el).find('[data-photo]')
      if (!pillar.headerPhoto) {
        expect(photos, pillar.name).toHaveLength(0)
        return
      }
      expect(photos, pillar.name).toHaveLength(1)
      expect(photos.find('img').attr('alt')).toBe(pillar.headerPhoto.alt)
    })
    // The fixtures cover both cases.
    expect(fixturePillars.some((p) => p.headerPhoto)).toBe(true)
    expect(fixturePillars.some((p) => !p.headerPhoto)).toBe(true)
  })

  it('shows a Photo credit only when the Photo has one', () => {
    pillars.each((i, el) => {
      const photo = fixturePillars[i]!.headerPhoto
      if (!photo) return
      const credit = page(el).find('[data-photo-credit]')
      if (!photo.credit) {
        expect(credit, photo.id).toHaveLength(0)
        return
      }
      expect(credit.text()).toContain(photo.credit.name)
      if (photo.credit.url) {
        expect(credit.find('a').attr('href')).toBe(photo.credit.url)
      }
    })
    const photos = fixturePillars.flatMap((p) => p.headerPhoto ?? [])
    expect(photos.some((p) => p.credit)).toBe(true)
    expect(photos.some((p) => !p.credit)).toBe(true)
  })

  it('lazy-loads Pillar header Photos at several widths', () => {
    const images = page('main ol [data-photo] img')
    expect(images.length).toBeGreaterThan(0)
    images.each((_, img) => {
      const el = page(img)
      expect(el.attr('loading')).toBe('lazy')
      // Candidates are "<url> <width>w"; URLs (e.g. data: URIs) may contain commas.
      const widths = [
        ...(el.attr('srcset') ?? '').matchAll(/(\S+)\s+(\d+)w(?:,|$)/g),
      ].map((m) => Number(m[2]))
      expect(new Set(widths).size).toBeGreaterThan(1)
      expect(el.attr('sizes')).toBeTruthy()
    })
  })

  it("ends with a Let's talk call to action to the contact page", () => {
    const cta = page('main a').last()
    expect(cta.text()).toMatch(/let['’]s talk/i)
    expect(cta.attr('href')).toBe('/contact')
  })
})
