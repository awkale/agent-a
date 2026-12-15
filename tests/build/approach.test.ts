import { describe, expect, it } from 'vitest'

import { APPROACH } from '../../src/site-approach'
import { loadPage } from './dist'

describe('/approach', () => {
  const page = loadPage('/approach')
  const steps = page('main ol > li')

  it('shows Research, Strategy and Execution with their points, in order', () => {
    expect(steps).toHaveLength(APPROACH.length)
    expect(steps.map((_, el) => page(el).find('h2').text().trim()).get()).toEqual(['Research', 'Strategy', 'Execution'])
    steps.each((i, el) => {
      for (const point of APPROACH[i]!.points) {
        expect(page(el).text()).toContain(point.title)
        if ('text' in point) expect(page(el).text()).toContain(point.text)
      }
    })
  })

  it('numbers the steps 01, 02, 03', () => {
    const numbers = steps.map((_, el) => page(el).find('[data-pillar-number]').text().trim()).get()
    expect(numbers).toEqual(['01', '02', '03'])
  })

  it('has no Photos', () => {
    expect(page('main [data-photo]')).toHaveLength(0)
  })

  it("ends with a Let's talk call to action to the contact page", () => {
    const cta = page('main a').last()
    expect(cta.text()).toMatch(/let['’]s talk/i)
    expect(cta.attr('href')).toBe('/contact')
  })
})
