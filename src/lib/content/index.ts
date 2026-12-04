/**
 * The content module: the single entry point pages use to read site content.
 *
 * The source is chosen at build time by CONTENT_SOURCE:
 *   - "fixtures": local fixture content (tests, builds without credentials)
 *   - unset:      Contentful, using CONTENTFUL_SPACE_ID and CONTENTFUL_ACCESS_TOKEN
 */
import type {
  Agent,
  CaseStudy,
  CaseStudyWithNext,
  ContentSource,
  HomepagePhotos,
  LogoWallClient,
  Photo,
  Pillar,
  Testimonial,
} from './types'

export type {
  Agent,
  CaseStudy,
  CaseStudyWithNext,
  Client,
  HomepagePhotos,
  Image,
  LogoWallClient,
  Media,
  Photo,
  PhotoKind,
  PhotoSource,
  Pillar,
  ResponsiveImage,
  RichTextBlock,
  RichTextInline,
  Testimonial,
} from './types'

let source: Promise<ContentSource> | undefined

/** Shell env wins; import.meta.env covers values Astro loads from a local .env file. */
function env(name: string): string | undefined {
  return process.env[name] ?? import.meta.env[name]
}

function contentSource(): Promise<ContentSource> {
  source ??=
    env('CONTENT_SOURCE') === 'fixtures'
      ? import('./fixtures').then((m) => m.fixtureSource)
      : import('./contentful').then((m) =>
          m.createContentfulSource({
            spaceId: env('CONTENTFUL_SPACE_ID'),
            accessToken: env('CONTENTFUL_ACCESS_TOKEN'),
          })
        )
  return source
}

/** All Agents, in the editor-defined order. */
export async function getAgents(): Promise<Agent[]> {
  return (await contentSource()).getAgents()
}

/** All Pillars of the approach, in the editor-defined order, numbered from 1. */
export async function getPillars(): Promise<Pillar[]> {
  return (await contentSource()).getPillars()
}

/** All Case Studies, in sort order. Empty until the Case Study content type exists. */
export async function getCaseStudies(): Promise<CaseStudy[]> {
  return (await contentSource()).getCaseStudies()
}

/** The Case Studies an editor marked as featured, in sort order. */
export async function getFeaturedCaseStudies(): Promise<CaseStudy[]> {
  return (await getCaseStudies()).filter((caseStudy) => caseStudy.featured)
}

/**
 * The Clients on the logo wall: those set to show on it that have a logo,
 * alphabetically. Empty until the Client content type exists.
 */
export async function getLogoWallClients(): Promise<LogoWallClient[]> {
  return (await (await contentSource()).getClients())
    .filter((client): client is LogoWallClient => Boolean(client.showOnLogoWall && client.logo))
    .sort((a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }))
}

const HERO_PHOTOS = 3
const PHOTO_BREAKS = 2

/**
 * Where each Photo goes on the homepage, oldest Photos first, none used twice:
 * the hero grid takes the first three; "Let's talk" takes the next studio Photo
 * (people at work), or else the next Photo; up to two more become section breaks.
 */
export async function getHomepagePhotos(): Promise<HomepagePhotos> {
  const photos = await (await contentSource()).getPhotos()
  const hero = photos.slice(0, HERO_PHOTOS)
  const rest = photos.slice(HERO_PHOTOS)
  const letsTalk: Photo | undefined = rest.find((photo) => photo.kind === 'studio') ?? rest[0]
  const breaks = rest.filter((photo) => photo !== letsTalk).slice(0, PHOTO_BREAKS)
  return { hero, breaks, ...(letsTalk && { letsTalk }) }
}

/** Fewer Testimonials than this and the homepage section would look thin. */
const MIN_HOMEPAGE_TESTIMONIALS = 3

/**
 * The Testimonials for the homepage, oldest first: all published ones once
 * there are at least three, otherwise none (the section is then left out).
 */
export async function getHomepageTestimonials(): Promise<Testimonial[]> {
  const testimonials = await (await contentSource()).getTestimonials()
  return testimonials.length >= MIN_HOMEPAGE_TESTIMONIALS ? testimonials : []
}

/**
 * One Case Study by slug, plus the next one in sort order (the last wraps to
 * the first). Undefined when no Case Study has that slug.
 */
export async function getCaseStudy(slug: string): Promise<CaseStudyWithNext | undefined> {
  return withNext(await getCaseStudies()).find(({ caseStudy }) => caseStudy.slug === slug)
}

function withNext(caseStudies: CaseStudy[]): CaseStudyWithNext[] {
  return caseStudies.map((caseStudy, i) => ({
    caseStudy,
    next: caseStudies[(i + 1) % caseStudies.length]!,
  }))
}
