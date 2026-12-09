import { beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * The Contentful source's Agent read, with the Contentful SDK replaced by a
 * fake Delivery API (the only external boundary).
 */
const getEntries = vi.fn()
vi.mock('contentful', () => ({
  createClient: () => ({ withoutUnresolvableLinks: { getEntries } }),
}))

const { createContentfulSource } = await import('../../src/lib/content/contentful')
const source = createContentfulSource({ spaceId: 'space', accessToken: 'token' })

function agentEntry(fields: Record<string, unknown>) {
  return {
    sys: { id: 'ada' },
    fields: { firstName: 'Ada', lastName: 'Lovelace', title: 'Founder', ...fields },
  }
}

describe('Contentful Agents', () => {
  beforeEach(() => {
    getEntries.mockReset()
  })

  it('splits the bio into paragraphs at blank lines', async () => {
    getEntries.mockResolvedValue({
      items: [agentEntry({ bio: 'First paragraph.\n\n  Second,\nstill second.  \n \n\nThird.\n' })],
    })
    const [agent] = await source.getAgents()
    expect(agent?.bio).toEqual(['First paragraph.', 'Second,\nstill second.', 'Third.'])
  })

  it('has no bio paragraphs when the bio is empty', async () => {
    getEntries.mockResolvedValue({ items: [agentEntry({ bio: '  ' })] })
    expect((await source.getAgents())[0]?.bio).toEqual([])
  })

  it('does not need a headshot', async () => {
    getEntries.mockResolvedValue({ items: [agentEntry({})] })
    expect(await source.getAgents()).toEqual([{ id: 'ada', name: 'Ada Lovelace', title: 'Founder', bio: [] }])
  })
})
