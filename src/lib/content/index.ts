/**
 * The content module: the single entry point pages use to read site content.
 *
 * The source is chosen at build time by CONTENT_SOURCE:
 *   - "fixtures": local fixture content (tests, builds without credentials)
 *   - unset:      Contentful, using CONTENTFUL_SPACE_ID and CONTENTFUL_ACCESS_TOKEN (published content).
 *                 In local dev (`astro dev`), CONTENTFUL_PREVIEW_TOKEN, if set, shows drafts too.
 */
import type {
  Agent,
  ApproachFilm,
  CaseStudy,
  CaseStudyWithNext,
  ContentSource,
  HeroSky,
  HomepagePhotos,
  Image,
  LogoWallClient,
  Photo,
  PhotoPlacement,
  Pillar,
  Testimonial,
} from './types'

export type {
  Agent,
  ApproachFilm,
  CaseStudy,
  CaseStudyWithNext,
  Client,
  HeroSky,
  HomepagePhotos,
  Image,
  ImageSource,
  LogoWallClient,
  Media,
  Photo,
  PhotoKind,
  PhotoPlacement,
  Pillar,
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
          m.createContentfulSource(m.contentfulSettings(env, { dev: import.meta.env.DEV }))
        )
  return source
}

/** The homepage hero video and its frames; undefined when they are missing (the hero then shows the logo alone). */
export async function getHeroSky(): Promise<HeroSky | undefined> {
  return (await contentSource()).getHeroSky()
}

/** The Approach page film and its frames; undefined when they are missing (the page then shows its text on a plain band). */
export async function getApproachFilm(): Promise<ApproachFilm | undefined> {
  return (await contentSource()).getApproachFilm()
}

/** All Agents, in the editor-defined order. */
export async function getAgents(): Promise<Agent[]> {
  return (await contentSource()).getAgents()
}

const TEASER_AGENTS = 5

/** The Agents in the homepage teaser: the first five, in the editor-defined order. */
export async function getTeaserAgents(): Promise<Agent[]> {
  return (await getAgents()).slice(0, TEASER_AGENTS)
}

/** All Pillars of the approach, in the editor-defined order, numbered from 1. */
export async function getPillars(): Promise<Pillar[]> {
  return (await contentSource()).getPillars()
}

/** A Pillar's number as shown on the site: two digits, e.g. 01, 02… */
export function pillarLabel(pillar: Pick<Pillar, 'number'>): string {
  return String(pillar.number).padStart(2, '0')
}

/**
 * A Case Study's page title: its title, followed by "for <Client>" unless the title already names the Client
 * (migrated titles read "Client: category").
 */
export function caseStudyPageTitle(caseStudy: { title: string; client: { name: string } }): string {
  const { title, client } = caseStudy
  return title.toLowerCase().includes(client.name.toLowerCase()) ? title : `${title} for ${client.name}`
}

/** An image's renditions as a `srcset` attribute: `<url> <width>w`, smallest first. */
export function srcset(image: Image): string {
  return image.sources.map((source) => `${source.url} ${source.width}w`).join(', ')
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

/** The names in the "Who we've worked with" list, in the editor-defined order. */
export async function getWorkedWith(): Promise<string[]> {
  return (await contentSource()).getWorkedWith()
}

/** A word-for-word key for matching names: lowercase, accents and punctuation dropped, words kept. */
function nameWords(name: string): string[] {
  return name
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
}

/** Whether one name's words open the other's: "Waterloo" and "Waterloo Sparkling", "Suntory" and "Suntory Global Spirits". */
function namesMatch(a: string, b: string): boolean {
  const [x, y] = [nameWords(a), nameWords(b)]
  if (x.length === 0 || y.length === 0) return false
  const [short, long] = x.length <= y.length ? [x, y] : [y, x]
  return short.every((word, i) => word === long[i])
}

/** A Case Study with something to read beyond its one-line summary. */
function hasContent(caseStudy: CaseStudy): boolean {
  return caseStudy.body.length > 0 || caseStudy.gallery.length > 0 || caseStudy.heroMedia !== undefined
}

/**
 * The "Who we've worked with" names, each with the page of its Case Study when there is one: the first
 * (in sort order) whose Client matches the name and that has content beyond its summary. A name with no
 * such Case Study has no href.
 */
export async function getWorkedWithLinks(): Promise<{ name: string; href?: string }[]> {
  const [names, caseStudies] = await Promise.all([getWorkedWith(), getCaseStudies()])
  return names.map((name) => {
    const match = caseStudies.find((caseStudy) => hasContent(caseStudy) && namesMatch(caseStudy.client.name, name))
    return match ? { name, href: `/work/${match.slug}/` } : { name }
  })
}

const HERO_PHOTOS = 6
const PHOTO_BREAKS = 2

/**
 * The homepage's Photos, where editors placed them: up to three in the hero grid,
 * up to two section breaks and one beside "Let's talk". Within a placement,
 * Photos go by placement order, then oldest upload first.
 */
export async function getHomepagePhotos(): Promise<HomepagePhotos> {
  const photos = await (await contentSource()).getPhotos()
  const placed = (placement: PhotoPlacement) =>
    photos
      .filter((photo) => photo.placement === placement)
      // Stable sort: equal placement orders keep upload order.
      .sort((a, b) => (a.placementOrder ?? Number.MAX_SAFE_INTEGER) - (b.placementOrder ?? Number.MAX_SAFE_INTEGER))
  const [letsTalk]: (Photo | undefined)[] = placed('letsTalk')
  return {
    hero: placed('hero').slice(0, HERO_PHOTOS),
    breaks: placed('sectionBreak').slice(0, PHOTO_BREAKS),
    ...(letsTalk && { letsTalk }),
  }
}

/** Fewer Testimonials than this and the homepage section would look thin. */
const MIN_HOMEPAGE_TESTIMONIALS = 3

const STUDIO_PHOTOS = 3

/** Studio Photos (Agent A's own photos of its people at work), at most three, in placement order. For the team page. */
export async function getStudioPhotos(): Promise<Photo[]> {
  const photos = await (await contentSource()).getPhotos()
  return photos
    .filter((photo) => photo.kind === 'studio')
    .sort((a, b) => (a.placementOrder ?? Number.MAX_SAFE_INTEGER) - (b.placementOrder ?? Number.MAX_SAFE_INTEGER))
    .slice(0, STUDIO_PHOTOS)
}

/** The Photo for the band on the Team page: the first one placed there, in placement order; undefined if none. */
export async function getTeamPhoto(): Promise<Photo | undefined> {
  const photos = await (await contentSource()).getPhotos()
  return photos
    .filter((photo) => photo.placement === 'team')
    .sort((a, b) => (a.placementOrder ?? Number.MAX_SAFE_INTEGER) - (b.placementOrder ?? Number.MAX_SAFE_INTEGER))[0]
}

/**
 * The Testimonials for the homepage, oldest first: all published ones once
 * there are at least three, otherwise none (the section is then left out).
 */
export async function getHomepageTestimonials(): Promise<Testimonial[]> {
  const testimonials = await (await contentSource()).getTestimonials()
  return testimonials.length >= MIN_HOMEPAGE_TESTIMONIALS ? testimonials : []
}

/**
 * One Case Study by slug, plus the next one: "Next mission" cycles through the featured Case Studies only,
 * in grid order (the last wraps to the first). A Case Study that is not featured points to the first
 * featured one. With no featured Case Studies, it cycles through all of them. Undefined when no Case Study
 * has that slug.
 */
export async function getCaseStudy(slug: string): Promise<CaseStudyWithNext | undefined> {
  return withNext(await getCaseStudies()).find(({ caseStudy }) => caseStudy.slug === slug)
}

function withNext(caseStudies: CaseStudy[]): CaseStudyWithNext[] {
  const featured = caseStudies.filter((caseStudy) => caseStudy.featured)
  const cycle = featured.length > 0 ? featured : caseStudies
  return caseStudies.map((caseStudy) => {
    const { heroMedia } = caseStudy
    const at = cycle.indexOf(caseStudy)
    return {
      caseStudy,
      next: cycle[(at + 1) % cycle.length]!,
      ...(heroMedia?.kind === 'image' && { shareImage: heroMedia.image }),
    }
  })
}
