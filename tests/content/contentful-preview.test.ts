import { beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * Drafts in local dev: which Contentful API the source talks to, and when the preview token is used.
 * The Contentful SDK is replaced by a fake that records how the client was created.
 */
const createClient = vi.fn((_options: Record<string, unknown>) => ({ withoutUnresolvableLinks: {} }))
vi.mock('contentful', () => ({ createClient }))

const { createContentfulSource, contentfulSettings } = await import('../../src/lib/content/contentful')

beforeEach(() => {
  createClient.mockClear()
})

describe('createContentfulSource', () => {
  it('reads published content from the Delivery API by default', () => {
    createContentfulSource({ spaceId: 'space', accessToken: 'delivery' })
    expect(createClient).toHaveBeenCalledWith({ space: 'space', accessToken: 'delivery' })
  })

  it('reads drafts from the Preview API when given a preview token', () => {
    createContentfulSource({ spaceId: 'space', accessToken: 'delivery', previewToken: 'preview' })
    expect(createClient).toHaveBeenCalledWith({
      space: 'space',
      accessToken: 'preview',
      host: 'preview.contentful.com',
    })
  })
})

describe('contentfulSettings', () => {
  const vars: Record<string, string> = {
    CONTENTFUL_SPACE_ID: 'space',
    CONTENTFUL_ACCESS_TOKEN: 'delivery',
    CONTENTFUL_PREVIEW_TOKEN: 'preview',
  }
  const read = (name: string) => vars[name]

  it('uses the preview token in local dev, so drafts show', () => {
    expect(contentfulSettings(read, { dev: true }).previewToken).toBe('preview')
  })

  it('never uses the preview token in a build, so drafts are never published', () => {
    expect(contentfulSettings(read, { dev: false })).toEqual({ spaceId: 'space', accessToken: 'delivery' })
  })
})
