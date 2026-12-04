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
  Pillar,
} from './types'

export type {
  Agent,
  CaseStudy,
  CaseStudyWithNext,
  Client,
  Image,
  Media,
  Photo,
  PhotoKind,
  PhotoSource,
  Pillar,
  ResponsiveImage,
  RichTextBlock,
  RichTextInline,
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

/**
 * One Case Study by slug, plus the next one in sort order (the last wraps to
 * the first). Undefined when no Case Study has that slug.
 */
export async function getCaseStudy(
  slug: string
): Promise<CaseStudyWithNext | undefined> {
  return withNext(await getCaseStudies()).find(
    ({ caseStudy }) => caseStudy.slug === slug
  )
}

function withNext(caseStudies: CaseStudy[]): CaseStudyWithNext[] {
  return caseStudies.map((caseStudy, i) => ({
    caseStudy,
    next: caseStudies[(i + 1) % caseStudies.length]!,
  }))
}
