import { beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * The Contentful source's Testimonial read, with the Contentful SDK replaced
 * by a fake Delivery API (the only external boundary).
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

/** The error the SDK throws for `content_type=testimonial` before the migration runs. */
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

const northwind = { sys: { id: 'client-nw' }, fields: { name: 'Northwind' } }
const reserve = {
  sys: { id: 'cs-reserve' },
  fields: { title: 'Launching Reserve', slug: 'reserve', client: northwind },
}

function testimonialEntry(id: string, fields: Record<string, unknown>) {
  return {
    sys: { id },
    fields: { quote: 'They changed how we see our drinkers.', personName: 'Ana Ruiz', personRole: 'CMO', ...fields },
  }
}

describe('Contentful Testimonials', () => {
  beforeEach(() => {
    getEntries.mockReset()
  })

  it('reads no Testimonials, rather than failing, before the content type exists', async () => {
    getEntries.mockRejectedValue(unknownContentTypeError())
    await expect(source.getTestimonials()).resolves.toEqual([])
  })

  it('still fails the build on any other Contentful error', async () => {
    getEntries.mockRejectedValue(new Error('401 Unauthorized'))
    await expect(source.getTestimonials()).rejects.toThrow('401 Unauthorized')
  })

  it('maps the quote, person, role, Client and linked Case Study', async () => {
    getEntries.mockResolvedValue({
      items: [
        testimonialEntry('t1', { quote: '  Fearless work.  ', client: northwind, caseStudy: reserve }),
        testimonialEntry('t2', { client: northwind }),
      ],
    })
    expect(await source.getTestimonials()).toEqual([
      {
        id: 't1',
        quote: 'Fearless work.',
        personName: 'Ana Ruiz',
        personRole: 'CMO',
        client: { id: 'client-nw', name: 'Northwind' },
        caseStudy: { slug: 'reserve', title: 'Launching Reserve' },
      },
      {
        id: 't2',
        quote: 'They changed how we see our drinkers.',
        personName: 'Ana Ruiz',
        personRole: 'CMO',
        client: { id: 'client-nw', name: 'Northwind' },
      },
    ])
  })

  it('skips Testimonials missing a quote, person, role or published Client', async () => {
    getEntries.mockResolvedValue({
      items: [
        testimonialEntry('no-quote', { quote: ' ', client: northwind }),
        testimonialEntry('no-name', { personName: undefined, client: northwind }),
        testimonialEntry('no-role', { personRole: '', client: northwind }),
        testimonialEntry('no-client', {}),
        testimonialEntry('ok', { client: northwind }),
      ],
    })
    expect((await source.getTestimonials()).map((t) => t.id)).toEqual(['ok'])
  })

  it('drops the Case Study link when that Case Study has no page', async () => {
    const noClient = { sys: { id: 'cs-x' }, fields: { title: 'Orphan', slug: 'orphan' } }
    const noSlug = { sys: { id: 'cs-y' }, fields: { title: 'Draft', client: northwind } }
    getEntries.mockResolvedValue({
      items: [
        testimonialEntry('t1', { client: northwind, caseStudy: noClient }),
        testimonialEntry('t2', { client: northwind, caseStudy: noSlug }),
      ],
    })
    const testimonials = await source.getTestimonials()
    expect(testimonials.map((t) => t.caseStudy)).toEqual([undefined, undefined])
  })
})
