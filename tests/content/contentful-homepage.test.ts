import { beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * The Contentful source's Client and Photo reads (used by the homepage), with
 * the Contentful SDK replaced by a fake Delivery API (the only external boundary).
 */
const getEntries = vi.fn()
vi.mock('contentful', () => ({
  createClient: () => ({ withoutUnresolvableLinks: { getEntries } }),
}))

const { createContentfulSource } = await import('../../src/lib/content/contentful')
const source = createContentfulSource({
  spaceId: 'space',
  accessToken: 'token',
})

/** The error the SDK throws for a `content_type` the space does not have yet. */
function unknownContentTypeError(): Error {
  const error = new Error(
    JSON.stringify({
      status: 400,
      details: { errors: [{ name: 'unknownContentType', value: 'DOESNOTEXIST' }] },
    })
  )
  error.name = 'InvalidQuery'
  return error
}

function imageAsset(id: string, width = 800, height = 400) {
  return {
    sys: { id },
    fields: {
      title: `${id} title`,
      description: `${id} description`,
      file: {
        url: `//images.ctfassets.net/space/${id}/logo.png`,
        contentType: 'image/png',
        details: { image: { width, height } },
      },
    },
  }
}

describe('Contentful Clients', () => {
  beforeEach(() => {
    getEntries.mockReset()
  })

  it('reads no Clients, rather than failing, before the content type exists', async () => {
    getEntries.mockRejectedValue(unknownContentTypeError())
    await expect(source.getClients()).resolves.toEqual([])
  })

  it('still fails the build on any other Contentful error', async () => {
    getEntries.mockRejectedValue(new Error('401 Unauthorized'))
    await expect(source.getClients()).rejects.toThrow('401 Unauthorized')
  })

  it('maps name, logo-wall setting and logo, with the Client name as alt text', async () => {
    getEntries.mockResolvedValue({
      items: [
        { sys: { id: 'c1' }, fields: { name: 'Northwind', showOnLogoWall: true, logo: imageAsset('nw') } },
        { sys: { id: 'c2' }, fields: { name: 'Acme' } },
      ],
    })
    expect(await source.getClients()).toEqual([
      {
        id: 'c1',
        name: 'Northwind',
        showOnLogoWall: true,
        logo: {
          url: 'https://images.ctfassets.net/space/nw/logo.png?w=400&fm=webp&q=80',
          alt: 'Northwind',
          width: 400,
          height: 200,
          sources: [
            { url: 'https://images.ctfassets.net/space/nw/logo.png?w=200&fm=webp&q=80', width: 200 },
            { url: 'https://images.ctfassets.net/space/nw/logo.png?w=400&fm=webp&q=80', width: 400 },
            { url: 'https://images.ctfassets.net/space/nw/logo.png?w=800&fm=webp&q=80', width: 800 },
          ],
        },
      },
      { id: 'c2', name: 'Acme', showOnLogoWall: false },
    ])
  })
})

describe('Contentful Photos', () => {
  beforeEach(() => {
    getEntries.mockReset()
  })

  it('reads no Photos, rather than failing, before the content type exists', async () => {
    getEntries.mockRejectedValue(unknownContentTypeError())
    await expect(source.getPhotos()).resolves.toEqual([])
  })

  it('maps Photos, skipping any without alt text or image', async () => {
    getEntries.mockResolvedValue({
      items: [
        { sys: { id: 'p1' }, fields: { image: imageAsset('a', 1200, 800), alt: 'A street', kind: 'atmosphere' } },
        { sys: { id: 'p2' }, fields: { image: imageAsset('b'), alt: ' ', kind: 'studio' } },
        { sys: { id: 'p3' }, fields: { alt: 'No image', kind: 'studio' } },
      ],
    })
    const photos = await source.getPhotos()
    expect(photos.map((p) => p.id)).toEqual(['p1'])
    expect(photos[0]).toMatchObject({ alt: 'A street', kind: 'atmosphere', width: 1200, height: 800 })
  })

  it('never offers a Photo wider than the Images API serves (4000px), however wide the original', async () => {
    getEntries.mockResolvedValue({
      items: [
        { sys: { id: 'p1' }, fields: { image: imageAsset('wide', 6000, 4000), alt: 'Wide', kind: 'atmosphere' } },
      ],
    })
    const [photo] = await source.getPhotos()
    const widths = photo!.sources.map((source) => source.width)
    expect(Math.max(...widths)).toBe(4000)
    expect(photo!.width).toBe(4000)
    expect(photo!.url).toContain('?w=4000&')
    for (const source of photo!.sources) expect(source.url).not.toMatch(/w=(?:[5-9]\d{3}|\d{5,})/)
  })

  it('maps homepage placement and placement order; a Photo without a placement is placed nowhere', async () => {
    getEntries.mockResolvedValue({
      items: [
        {
          sys: { id: 'p1' },
          fields: { image: imageAsset('a'), alt: 'Hero', kind: 'studio', placement: 'hero', placementOrder: 2 },
        },
        { sys: { id: 'p2' }, fields: { image: imageAsset('b'), alt: 'Unplaced', kind: 'atmosphere' } },
        { sys: { id: 'p3' }, fields: { image: imageAsset('c'), alt: 'Odd', kind: 'atmosphere', placement: 'footer' } },
      ],
    })
    const photos = await source.getPhotos()
    expect(photos.map((p) => [p.id, p.placement, p.placementOrder])).toEqual([
      ['p1', 'hero', 2],
      ['p2', 'none', undefined],
      ['p3', 'none', undefined],
    ])
  })
})
