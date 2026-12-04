import { describe, expect, it } from 'vitest'

import { fixtureAgents } from '../../src/lib/content/fixtures/agents'
import { loadPage } from './dist'

describe('/team', () => {
  const page = loadPage('/team')

  it('shows every Agent with name, title and headshot', () => {
    for (const agent of fixtureAgents) {
      const card = page('article').filter((_, el) => page(el).find('h2').text().includes(agent.name))
      expect(card, agent.name).toHaveLength(1)
      expect(card.text()).toContain(agent.title)
      expect(card.find('img').attr('src')).toBeTruthy()
    }
  })

  it('lists Agents in content order', () => {
    const names = page('article h2')
      .map((_, el) => page(el).text().trim())
      .get()
    expect(names).toEqual(fixtureAgents.map((agent) => agent.name))
  })

  it('puts each bio in a native disclosure element, one paragraph per bio paragraph', () => {
    for (const agent of fixtureAgents) {
      const details = page('article')
        .filter((_, el) => page(el).find('h2').text().includes(agent.name))
        .find('details')
      expect(details, agent.name).toHaveLength(1)
      expect(details.find('summary').text().trim()).not.toBe('')
      const paragraphs = details
        .find('p')
        .map((_, el) => page(el).text().trim())
        .get()
      expect(paragraphs, agent.name).toEqual(agent.bio)
    }
    // The fixtures include a bio with more than one paragraph.
    expect(fixtureAgents.some((agent) => agent.bio.length > 1)).toBe(true)
  })

  it('offers each headshot at several widths', () => {
    page('article img').each((_, img) => {
      expect(page(img).attr('srcset')?.match(/ \d+w/g)?.length).toBeGreaterThan(1)
      expect(page(img).attr('sizes')).toBeTruthy()
    })
  })

  it("ends with a Let's talk call to action to the contact page", () => {
    const cta = page('main a').last()
    expect(cta.text()).toMatch(/let['’]s talk/i)
    expect(cta.attr('href')).toBe('/contact')
  })
})
