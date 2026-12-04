import { describe, expect, it } from 'vitest'
import { fixtureAgents } from '../../src/lib/content/fixtures/agents'
import { loadPage } from './dist'

describe('/team', () => {
  const page = loadPage('/team')

  it('shows every Agent with name, title and headshot', () => {
    for (const agent of fixtureAgents) {
      const card = page('article').filter((_, el) =>
        page(el).find('h2').text().includes(agent.name)
      )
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

  it('puts each bio in a native disclosure element', () => {
    for (const agent of fixtureAgents) {
      const details = page('article details').filter((_, el) =>
        page(el).text().includes(agent.bio)
      )
      expect(details, agent.name).toHaveLength(1)
      expect(details.find('summary').text().trim()).not.toBe('')
    }
  })
})
