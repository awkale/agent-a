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

  it("ends with a Let's talk call to action to the contact page", () => {
    const cta = page('main a').last()
    expect(cta.text()).toMatch(/let['’]s talk/i)
    expect(cta.attr('href')).toBe('/contact')
  })
})
