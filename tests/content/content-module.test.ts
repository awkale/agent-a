import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

import { fixtureSource } from '../../src/lib/content/fixtures'
import { fixtureAgents } from '../../src/lib/content/fixtures/agents'
import { fixtureCaseStudies } from '../../src/lib/content/fixtures/case-studies'
import { fixturePhotos } from '../../src/lib/content/fixtures/photos'
import type { Agent, CaseStudy, Photo, PhotoPlacement } from '../../src/lib/content/types'

/**
 * The content module's reads (src/lib/content/index.ts), from fixture content.
 * Where a rule needs content the fixtures don't have, the fixture source's read is stubbed.
 */
let content: typeof import('../../src/lib/content')

beforeAll(async () => {
  process.env.CONTENT_SOURCE = 'fixtures'
  content = await import('../../src/lib/content')
})

afterEach(() => {
  vi.restoreAllMocks()
})

const { placementOrder: _order, ...unplacedPhoto } = fixturePhotos.cityAtDusk

/** A Photo with the given placement, uploaded in the order the test lists it. */
const placed = (id: string, placement: PhotoPlacement, placementOrder?: number): Photo => ({
  ...unplacedPhoto,
  id,
  alt: id,
  placement,
  ...(placementOrder !== undefined && { placementOrder }),
})

describe('getHomepagePhotos', () => {
  const ids = (photos: Photo[]) => photos.map((photo) => photo.id)

  it('puts each Photo where its editor placed it, ignoring Photos placed nowhere', async () => {
    vi.spyOn(fixtureSource, 'getPhotos').mockResolvedValue([
      placed('talk', 'letsTalk'),
      placed('none', 'none'),
      placed('hero', 'hero'),
      placed('break', 'sectionBreak'),
    ])
    const photos = await content.getHomepagePhotos()
    expect(ids(photos.hero)).toEqual(['hero'])
    expect(ids(photos.breaks)).toEqual(['break'])
    expect(photos.letsTalk?.id).toBe('talk')
  })

  it('orders within a placement by placement order, then oldest upload first', async () => {
    vi.spyOn(fixtureSource, 'getPhotos').mockResolvedValue([
      placed('old-unordered', 'hero'),
      placed('second', 'hero', 2),
      placed('new-unordered', 'hero'),
      placed('first', 'hero', 1),
    ])
    expect(ids((await content.getHomepagePhotos()).hero)).toEqual(['first', 'second', 'old-unordered', 'new-unordered'])
  })

  it('takes at most six hero Photos (the mosaic), two section breaks and one "Let’s talk" Photo', async () => {
    vi.spyOn(fixtureSource, 'getPhotos').mockResolvedValue([
      ...['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'h7'].map((id) => placed(id, 'hero')),
      ...['b1', 'b2', 'b3'].map((id) => placed(id, 'sectionBreak')),
      placed('t2', 'letsTalk', 2),
      placed('t1', 'letsTalk', 1),
    ])
    const photos = await content.getHomepagePhotos()
    expect(ids(photos.hero)).toEqual(['h1', 'h2', 'h3', 'h4', 'h5', 'h6'])
    expect(ids(photos.breaks)).toEqual(['b1', 'b2'])
    expect(photos.letsTalk?.id).toBe('t1')
  })

  it('leaves the "Let’s talk" Photo out when none is placed there', async () => {
    vi.spyOn(fixtureSource, 'getPhotos').mockResolvedValue([placed('hero', 'hero')])
    expect(await content.getHomepagePhotos()).toEqual({ hero: [placed('hero', 'hero')], breaks: [] })
  })
})

describe('getTeaserAgents', () => {
  it('is the first five Agents, in the editor-defined order', async () => {
    const agent = (id: string): Agent => ({ ...fixtureAgents[0]!, id })
    vi.spyOn(fixtureSource, 'getAgents').mockResolvedValue(['a', 'b', 'c', 'd', 'e', 'f'].map(agent))
    expect((await content.getTeaserAgents()).map((a) => a.id)).toEqual(['a', 'b', 'c', 'd', 'e'])
  })
})

describe('getWorkedWithLinks', () => {
  const study = (slug: string, client: string, content: Partial<CaseStudy> = {}): CaseStudy => ({
    ...fixtureCaseStudies[0]!,
    slug,
    client: { id: slug, name: client },
    body: [],
    gallery: [],
    heroMedia: undefined,
    ...content,
  })

  it('links a name to the first Case Study of its Client that has content, matching names that open alike', async () => {
    vi.spyOn(fixtureSource, 'getWorkedWith').mockResolvedValue([
      'Waterloo Sparkling',
      'Suntory',
      'Etsy',
      'Haleon',
      'Diageo',
    ])
    vi.spyOn(fixtureSource, 'getCaseStudies').mockResolvedValue([
      study('etsy-empty', 'Etsy'),
      study('waterloo', 'Waterloo', { heroMedia: fixtureCaseStudies[0]!.heroMedia }),
      study('jim-beam', 'Suntory Global Spirits', { body: fixtureCaseStudies[0]!.body }),
      study('diageo-empty', 'Diageo'),
      study('diageo-full', 'Diageo', { body: fixtureCaseStudies[0]!.body }),
    ])
    expect(await content.getWorkedWithLinks()).toEqual([
      { name: 'Waterloo Sparkling', href: '/work/waterloo/' },
      { name: 'Suntory', href: '/work/jim-beam/' },
      { name: 'Etsy' },
      { name: 'Haleon' },
      { name: 'Diageo', href: '/work/diageo-full/' },
    ])
  })

  it('does not match a name that only shares letters with a Client', async () => {
    vi.spyOn(fixtureSource, 'getWorkedWith').mockResolvedValue(['Sun'])
    vi.spyOn(fixtureSource, 'getCaseStudies').mockResolvedValue([
      study('suntory', 'Suntory', { body: fixtureCaseStudies[0]!.body }),
    ])
    expect(await content.getWorkedWithLinks()).toEqual([{ name: 'Sun' }])
  })
})

describe('getStudioPhotos', () => {
  it('returns studio Photos only, at most three, in placement order', async () => {
    const studio = (id: string, placementOrder?: number): Photo => ({
      ...placed(id, 'hero', placementOrder),
      kind: 'studio',
    })
    vi.spyOn(fixtureSource, 'getPhotos').mockResolvedValue([
      placed('stock', 'hero', 1),
      studio('s3', 3),
      studio('s1', 1),
      studio('s-unordered'),
      studio('s2', 2),
    ])
    expect((await content.getStudioPhotos()).map((photo) => photo.id)).toEqual(['s1', 's2', 's3'])
  })
})

describe('getTeamPhoto', () => {
  it('returns the first Photo placed on the Team page, in placement order', async () => {
    vi.spyOn(fixtureSource, 'getPhotos').mockResolvedValue([
      placed('home', 'hero', 1),
      placed('team-late', 'team', 2),
      placed('team-first', 'team', 1),
    ])
    expect((await content.getTeamPhoto())?.id).toBe('team-first')
  })

  it('is undefined when no Photo is placed on the Team page, so the band is left out', async () => {
    vi.spyOn(fixtureSource, 'getPhotos').mockResolvedValue([placed('home', 'hero', 1)])
    expect(await content.getTeamPhoto()).toBeUndefined()
  })

  it('is not used by the homepage', async () => {
    vi.spyOn(fixtureSource, 'getPhotos').mockResolvedValue([placed('team', 'team', 1)])
    const home = await content.getHomepagePhotos()
    expect([...home.hero, ...home.breaks]).toEqual([])
  })
})

describe('pillarLabel', () => {
  it('writes a Pillar’s number with two digits', () => {
    expect(content.pillarLabel({ number: 1 })).toBe('01')
    expect(content.pillarLabel({ number: 12 })).toBe('12')
  })
})

describe('caseStudyPageTitle', () => {
  const titled = (title: string) => ({ title, client: { name: 'Waterloo' } })

  it('names the Client when the title does not', () => {
    expect(content.caseStudyPageTitle(titled('Water down nothing'))).toBe('Water down nothing for Waterloo')
  })

  it('does not repeat a Client the title already names', () => {
    expect(content.caseStudyPageTitle(titled('Waterloo: Communications'))).toBe('Waterloo: Communications')
    expect(content.caseStudyPageTitle(titled('Launching waterloo sparkling'))).toBe('Launching waterloo sparkling')
  })
})

describe('getCaseStudy share image', () => {
  it('is the hero image, for link previews', async () => {
    const found = await content.getCaseStudy('northwind-reserve')
    expect(found?.shareImage?.alt).toBe('Northwind Reserve hero shot')
  })

  it('is absent when the hero media is a video', async () => {
    const found = await content.getCaseStudy('northwind-spritz')
    expect(found?.caseStudy.heroMedia?.kind).toBe('video')
    expect(found?.shareImage).toBeUndefined()
  })
})

describe('srcset', () => {
  it('lists every rendition as "<url> <width>w", smallest first', () => {
    expect(
      content.srcset({
        url: 'b',
        alt: 'x',
        width: 800,
        height: 400,
        sources: [
          { url: 'a', width: 400 },
          { url: 'b', width: 800 },
        ],
      })
    ).toBe('a 400w, b 800w')
  })
})
