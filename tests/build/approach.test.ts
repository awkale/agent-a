import { describe, expect, it } from 'vitest'

import { APPROACH } from '../../src/site-approach'
import { loadPage } from './dist'

describe('/approach', () => {
  const page = loadPage('/approach')
  const steps = page('main ol > li')

  it('shows Research, Strategy and Execution, each with a lead-in line and a short list, in order', () => {
    expect(steps).toHaveLength(APPROACH.length)
    expect(steps.map((_, el) => page(el).find('h2').text().trim()).get()).toEqual(['Research', 'Strategy', 'Execution'])
    steps.each((i, el) => {
      const step = APPROACH[i]!
      expect(page(el).find('p').first().text().trim()).toBe(step.lead)
      const items = page(el)
        .find('[data-approach-list] li')
        .map((_, li) => page(li).text().trim())
        .get()
      expect(items).toEqual([...step.list])
      // List lines carry no end punctuation.
      for (const item of items) expect(item).not.toMatch(/[.,;:!?]$/)
    })
  })

  it('puts the small-type line under the Research list only', () => {
    const notes = page('[data-approach-note]')
    expect(notes).toHaveLength(1)
    expect(notes.text().trim()).toBe('From in-home interviews, journals and focus groups to national surveys.')
    expect(steps.eq(0).find('[data-approach-note]')).toHaveLength(1)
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
