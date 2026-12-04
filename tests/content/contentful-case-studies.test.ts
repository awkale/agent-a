import { beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * The Contentful source's Case Study mapping, with the Contentful SDK replaced
 * by a fake Delivery API (the only external boundary).
 */
const getEntries = vi.fn()
vi.mock('contentful', () => ({
  createClient: () => ({ withoutUnresolvableLinks: { getEntries } }),
}))

const { createContentfulSource } =
  await import('../../src/lib/content/contentful')
const source = createContentfulSource({
  spaceId: 'space',
  accessToken: 'token',
})

/** The error the SDK throws for `content_type=caseStudy` before the migration runs. */
function unknownContentTypeError(): Error {
  const error = new Error(
    JSON.stringify({
      status: 400,
      statusText: 'Bad Request',
      message:
        'The query you sent was invalid. Probably a filter or ordering specification is not applicable to the type of a field.',
      details: {
        errors: [{ name: 'unknownContentType', value: 'DOESNOTEXIST' }],
      },
    })
  )
  error.name = 'InvalidQuery'
  return error
}

function imageAsset(
  id: string,
  description: string,
  width = 2400,
  height = 1600
) {
  return {
    sys: { id },
    fields: {
      title: `${id} title`,
      description,
      file: {
        url: `//images.ctfassets.net/space/${id}/file.jpg`,
        contentType: 'image/jpeg',
        details: { image: { width, height } },
      },
    },
  }
}

function videoAsset(id: string, title: string) {
  return {
    sys: { id },
    fields: {
      title,
      file: {
        url: `//videos.ctfassets.net/space/${id}/film.mp4`,
        contentType: 'video/mp4',
        details: {},
      },
    },
  }
}

const northwind = {
  sys: { id: 'client-1' },
  fields: { name: 'Northwind Spirits' },
}

function caseStudyEntry(id: string, fields: Record<string, unknown>) {
  return {
    sys: { id },
    fields: {
      title: `${id} title`,
      slug: id,
      client: northwind,
      summary: `${id} summary`,
      ...fields,
    },
  }
}

describe('Contentful Case Studies', () => {
  beforeEach(() => {
    getEntries.mockReset()
  })

  it('reads no Case Studies, rather than failing, before the content type exists', async () => {
    getEntries.mockRejectedValue(unknownContentTypeError())
    await expect(source.getCaseStudies()).resolves.toEqual([])
  })

  it('still fails the build on any other Contentful error', async () => {
    getEntries.mockRejectedValue(new Error('401 Unauthorized'))
    await expect(source.getCaseStudies()).rejects.toThrow('401 Unauthorized')
  })

  it('sorts by sort order, with unsorted Case Studies last', async () => {
    getEntries.mockResolvedValue({
      items: [
        caseStudyEntry('unsorted', {}),
        caseStudyEntry('second', { sortOrder: 2 }),
        caseStudyEntry('first', { sortOrder: 1 }),
      ],
    })
    const slugs = (await source.getCaseStudies()).map((c) => c.slug)
    expect(slugs).toEqual(['first', 'second', 'unsorted'])
  })

  it('maps Client, capabilities, featured and an empty body', async () => {
    getEntries.mockResolvedValue({
      items: [
        caseStudyEntry('plain', {
          capabilities: ['Innovation', 'Packaging'],
          featured: true,
        }),
      ],
    })
    const [caseStudy] = await source.getCaseStudies()
    expect(caseStudy).toMatchObject({
      id: 'plain',
      slug: 'plain',
      title: 'plain title',
      summary: 'plain summary',
      client: { id: 'client-1', name: 'Northwind Spirits' },
      capabilities: ['Innovation', 'Packaging'],
      featured: true,
      body: [],
      gallery: [],
    })
    expect(caseStudy?.heroMedia).toBeUndefined()
  })

  it('skips a Case Study whose Client is missing or unpublished', async () => {
    getEntries.mockResolvedValue({
      items: [caseStudyEntry('orphan', { client: undefined })],
    })
    await expect(source.getCaseStudies()).resolves.toEqual([])
  })

  it('maps images to responsive WebP and videos to playable sources', async () => {
    getEntries.mockResolvedValue({
      items: [
        caseStudyEntry('media', {
          heroMedia: imageAsset('hero', 'Bottle on the bar'),
          gallery: [
            imageAsset('small', '', 800, 600),
            videoAsset('film', 'Launch film'),
            { sys: { id: 'broken' }, fields: {} },
          ],
        }),
      ],
    })
    const [caseStudy] = await source.getCaseStudies()
    expect(caseStudy?.heroMedia).toEqual({
      kind: 'image',
      image: {
        url: 'https://images.ctfassets.net/space/hero/file.jpg?w=1600&fm=webp&q=80',
        alt: 'Bottle on the bar',
        width: 1600,
        height: 1067,
        srcset: [
          'https://images.ctfassets.net/space/hero/file.jpg?w=640&fm=webp&q=80 640w',
          'https://images.ctfassets.net/space/hero/file.jpg?w=1024&fm=webp&q=80 1024w',
          'https://images.ctfassets.net/space/hero/file.jpg?w=1600&fm=webp&q=80 1600w',
          'https://images.ctfassets.net/space/hero/file.jpg?w=2400&fm=webp&q=80 2400w',
        ].join(', '),
      },
    })
    expect(caseStudy?.gallery).toEqual([
      {
        kind: 'image',
        image: {
          url: 'https://images.ctfassets.net/space/small/file.jpg?w=800&fm=webp&q=80',
          // No description: falls back to the asset title.
          alt: 'small title',
          width: 800,
          height: 600,
          srcset: [
            'https://images.ctfassets.net/space/small/file.jpg?w=640&fm=webp&q=80 640w',
            'https://images.ctfassets.net/space/small/file.jpg?w=800&fm=webp&q=80 800w',
          ].join(', '),
        },
      },
      {
        kind: 'video',
        url: 'https://videos.ctfassets.net/space/film/film.mp4',
        mimeType: 'video/mp4',
        title: 'Launch film',
      },
    ])
  })

  it('maps the rich-text body to blocks', async () => {
    const text = (value: string, marks: string[] = []) => ({
      nodeType: 'text',
      value,
      marks: marks.map((type) => ({ type })),
      data: {},
    })
    getEntries.mockResolvedValue({
      items: [
        caseStudyEntry('story', {
          body: {
            nodeType: 'document',
            data: {},
            content: [
              {
                nodeType: 'heading-2',
                data: {},
                content: [text('The challenge')],
              },
              {
                nodeType: 'paragraph',
                data: {},
                content: [
                  text('Sold out. ', ['bold']),
                  {
                    nodeType: 'hyperlink',
                    data: { uri: 'https://example.com' },
                    content: [text('Press')],
                  },
                ],
              },
              {
                nodeType: 'unordered-list',
                data: {},
                content: [
                  {
                    nodeType: 'list-item',
                    data: {},
                    content: [
                      {
                        nodeType: 'paragraph',
                        data: {},
                        content: [text('One')],
                      },
                    ],
                  },
                ],
              },
              { nodeType: 'hr', data: {}, content: [] },
              {
                nodeType: 'embedded-asset-block',
                data: { target: videoAsset('clip', 'Clip') },
                content: [],
              },
              // An embed whose asset is unpublished is dropped, not rendered broken.
              { nodeType: 'embedded-asset-block', data: {}, content: [] },
            ],
          },
        }),
      ],
    })
    const [caseStudy] = await source.getCaseStudies()
    expect(caseStudy?.body).toEqual([
      {
        kind: 'heading',
        level: 2,
        content: [{ kind: 'text', text: 'The challenge' }],
      },
      {
        kind: 'paragraph',
        content: [
          { kind: 'text', text: 'Sold out. ', bold: true },
          {
            kind: 'link',
            href: 'https://example.com',
            content: [{ kind: 'text', text: 'Press' }],
          },
        ],
      },
      {
        kind: 'list',
        ordered: false,
        items: [
          [{ kind: 'paragraph', content: [{ kind: 'text', text: 'One' }] }],
        ],
      },
      { kind: 'rule' },
      {
        kind: 'media',
        media: {
          kind: 'video',
          url: 'https://videos.ctfassets.net/space/clip/film.mp4',
          mimeType: 'video/mp4',
          title: 'Clip',
        },
      },
    ])
  })
})
