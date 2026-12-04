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

function headshot(description?: string, width = 1500, height = 1500) {
  return {
    sys: { id: 'headshot' },
    fields: {
      title: 'headshot title',
      ...(description && { description }),
      file: {
        url: '//images.ctfassets.net/space/headshot/ada.jpg',
        contentType: 'image/jpeg',
        details: { image: { width, height } },
      },
    },
  }
}

function agentEntry(fields: Record<string, unknown>) {
  return {
    sys: { id: 'ada' },
    fields: { firstName: 'Ada', lastName: 'Lovelace', title: 'Founder', headshot: headshot(), ...fields },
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

  it('uses the editor’s headshot alt text', async () => {
    getEntries.mockResolvedValue({
      items: [agentEntry({ headshotAlt: ' Ada laughing ', headshot: headshot('Asset description') })],
    })
    expect((await source.getAgents())[0]?.headshot.alt).toBe('Ada laughing')
  })

  it('falls back to the asset description, then "<name>, headshot", until every Agent has alt text', async () => {
    getEntries.mockResolvedValue({ items: [agentEntry({ headshot: headshot('Asset description') })] })
    expect((await source.getAgents())[0]?.headshot.alt).toBe('Asset description')
    getEntries.mockResolvedValue({ items: [agentEntry({})] })
    expect((await source.getAgents())[0]?.headshot.alt).toBe('Ada Lovelace, headshot')
  })

  it('offers the headshot at several widths, never upscaled', async () => {
    getEntries.mockResolvedValue({ items: [agentEntry({ headshot: headshot(undefined, 1000, 1000) })] })
    const image = (await source.getAgents())[0]!.headshot
    const url = (w: number) => `https://images.ctfassets.net/space/headshot/ada.jpg?w=${w}&fm=webp&q=80`
    expect(image).toMatchObject({ url: url(800), width: 800, height: 800 })
    expect(image.sources).toEqual([
      { url: url(400), width: 400 },
      { url: url(800), width: 800 },
      { url: url(1000), width: 1000 },
    ])
  })
})
