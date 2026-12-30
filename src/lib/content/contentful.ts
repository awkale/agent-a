/**
 * Contentful content source. The ONLY file allowed to import the Contentful SDK.
 * Maps Contentful entries to domain types; nothing Contentful-shaped leaves this file.
 */
import { createClient, type Asset, type Entry, type EntryFieldTypes } from 'contentful'

import type {
  Agent,
  CaseStudy,
  Client,
  ContentSource,
  HeroSky,
  Image,
  Media,
  Photo,
  PhotoKind,
  PhotoPlacement,
  Pillar,
  RichTextBlock,
  RichTextInline,
  Testimonial,
} from './types'

/** Existing Contentful type `agents`, displayed as Agent. */
interface AgentsSkeleton {
  contentTypeId: 'agents'
  fields: {
    firstName: EntryFieldTypes.Symbol
    lastName: EntryFieldTypes.Symbol
    title: EntryFieldTypes.Symbol
    bio: EntryFieldTypes.Text
    headshot: EntryFieldTypes.AssetLink
    /** Added by contentful/content-types/0006. */
    headshotAlt: EntryFieldTypes.Symbol
    order: EntryFieldTypes.Integer
  }
}

/** Existing Contentful type `process`, displayed as Pillar. */
interface ProcessSkeleton {
  contentTypeId: 'process'
  fields: {
    processType: EntryFieldTypes.Symbol
    processDescription: EntryFieldTypes.Text
    order: EntryFieldTypes.Integer
    headerPhoto: EntryFieldTypes.EntryLink<PhotoSkeleton>
  }
}

/** Contentful type `photo` (contentful/content-types/0003, placement fields 0005). */
interface PhotoSkeleton {
  contentTypeId: 'photo'
  fields: {
    image: EntryFieldTypes.AssetLink
    alt: EntryFieldTypes.Symbol
    kind: EntryFieldTypes.Symbol<PhotoKind>
    creditName: EntryFieldTypes.Symbol
    creditLink: EntryFieldTypes.Symbol
    placement: EntryFieldTypes.Symbol<PhotoPlacement>
    placementOrder: EntryFieldTypes.Integer
  }
}

/** Content type `client` (contentful/content-types/0001), displayed as Client. */
interface ClientSkeleton {
  contentTypeId: 'client'
  fields: {
    name: EntryFieldTypes.Symbol
    logo: EntryFieldTypes.AssetLink
    showOnLogoWall: EntryFieldTypes.Boolean
  }
}

/** Content type `workedWith` (contentful/content-types/0007): one name in the "Who we've worked with" list. */
interface WorkedWithSkeleton {
  contentTypeId: 'workedWith'
  fields: {
    name: EntryFieldTypes.Symbol
    order: EntryFieldTypes.Integer
  }
}

/** Content type `caseStudy` (contentful/content-types/0002), displayed as Case Study. */
interface CaseStudySkeleton {
  contentTypeId: 'caseStudy'
  fields: {
    title: EntryFieldTypes.Symbol
    slug: EntryFieldTypes.Symbol
    client: EntryFieldTypes.EntryLink<ClientSkeleton>
    summary: EntryFieldTypes.Text
    body: EntryFieldTypes.RichText
    heroMedia: EntryFieldTypes.AssetLink
    gallery: EntryFieldTypes.Array<EntryFieldTypes.AssetLink>
    capabilities: EntryFieldTypes.Array<EntryFieldTypes.Symbol>
    featured: EntryFieldTypes.Boolean
    sortOrder: EntryFieldTypes.Number
    /** Added by contentful/content-types/0008. */
    result: EntryFieldTypes.Symbol
  }
}

/** Content type `testimonial` (contentful/content-types/0004), displayed as Testimonial. */
interface TestimonialSkeleton {
  contentTypeId: 'testimonial'
  fields: {
    quote: EntryFieldTypes.Text
    personName: EntryFieldTypes.Symbol
    personRole: EntryFieldTypes.Symbol
    client: EntryFieldTypes.EntryLink<ClientSkeleton>
    caseStudy: EntryFieldTypes.EntryLink<CaseStudySkeleton>
  }
}

type DeliveredAsset = Asset<'WITHOUT_UNRESOLVABLE_LINKS'>

/**
 * The renditions an image is offered at: `widths` for the srcset, capped at
 * `maxWidth` (default: the largest of `widths`) and never upscaled; `defaultWidth`
 * for `src` (default: the largest rendition).
 */
interface Renditions {
  widths: number[]
  maxWidth?: number
  defaultWidth?: number
  quality: number
}

const LOGO: Renditions = { widths: [200, 400, 800], defaultWidth: 400, quality: 80 }
const MEDIA: Renditions = { widths: [640, 1024, 1600, 2400], defaultWidth: 1600, quality: 80 }
/** The widest rendition the Contentful Images API serves: a larger `w` is refused (HTTP 400), so the image never loads. */
const MAX_IMAGE_WIDTH = 4000
/** Photos go up to the Images API's widest rendition, or their original width if that is narrower. */
const PHOTO: Renditions = { widths: [640, 1024, 1600, 2400], maxWidth: MAX_IMAGE_WIDTH, quality: 75 }

/** Editor-defined `order` ascending; entries without one go last. */
function byOrder(a: { fields: { order?: number } }, b: { fields: { order?: number } }): number {
  return (a.fields.order ?? Number.MAX_SAFE_INTEGER) - (b.fields.order ?? Number.MAX_SAFE_INTEGER)
}

/**
 * The homepage hero's three Contentful assets. Editors swap the clip by uploading a new file to the
 * same asset (Contentful keeps the id), so a new video needs no code change.
 */
const HERO_SKY_ASSETS = {
  video: 'gZGofi0md4FdI2EpDf0Wo',
  poster: '3bMi6aB2ozPWaR14aZP9pF',
  end: '5fyNYuLWPLI89pzfprHxP1',
}

/** The Approach page film's three Contentful assets (silent video, first frame, last frame). */
const APPROACH_FILM_ASSETS = {
  video: '35nZgalZlwrRXwKpDP7RfO',
  poster: '4BQWeaHHNtzND2CpZpHm7s',
  end: '5fqWds2k5liiUXmHzbc3Pn',
}

export interface ContentfulSettings {
  spaceId: string | undefined
  /** Content Delivery API token: published content. */
  accessToken: string | undefined
  /** Content Preview API token: drafts too. When set, the source reads from the Preview API. */
  previewToken?: string | undefined
}

/**
 * The Contentful settings from environment variables. The preview token is used only in local dev
 * (`astro dev`), so drafts show while editing but a build never publishes them, even if the token is set.
 */
export function contentfulSettings(
  read: (name: string) => string | undefined,
  mode: { dev: boolean }
): ContentfulSettings {
  const settings = { spaceId: read('CONTENTFUL_SPACE_ID'), accessToken: read('CONTENTFUL_ACCESS_TOKEN') }
  const previewToken = mode.dev ? read('CONTENTFUL_PREVIEW_TOKEN') : undefined
  return previewToken ? { ...settings, previewToken } : settings
}

export function createContentfulSource(env: ContentfulSettings): ContentSource {
  if (!env.spaceId || !env.accessToken) {
    throw new Error(
      'Contentful credentials missing: set CONTENTFUL_SPACE_ID and CONTENTFUL_ACCESS_TOKEN, ' +
        'or set CONTENT_SOURCE=fixtures to build from fixture content.'
    )
  }
  const client = createClient(
    env.previewToken
      ? { space: env.spaceId, accessToken: env.previewToken, host: 'preview.contentful.com' }
      : { space: env.spaceId, accessToken: env.accessToken }
  ).withoutUnresolvableLinks

  return {
    async getHeroSky(): Promise<HeroSky | undefined> {
      const { items } = await client.getAssets({ 'sys.id[in]': Object.values(HERO_SKY_ASSETS), limit: 10 })
      const url = (id: string): string | undefined => {
        const file = items.find((asset) => asset.sys.id === id)?.fields.file
        return file?.url ? `https:${file.url}` : undefined
      }
      const [videoUrl, posterUrl, endUrl] = [HERO_SKY_ASSETS.video, HERO_SKY_ASSETS.poster, HERO_SKY_ASSETS.end].map(
        url
      )
      return videoUrl && posterUrl && endUrl ? { videoUrl, posterUrl, endUrl } : undefined
    },

    async getApproachFilm(): Promise<HeroSky | undefined> {
      const { items } = await client.getAssets({ 'sys.id[in]': Object.values(APPROACH_FILM_ASSETS), limit: 10 })
      const url = (id: string): string | undefined => {
        const file = items.find((asset) => asset.sys.id === id)?.fields.file
        return file?.url ? `https:${file.url}` : undefined
      }
      const [videoUrl, posterUrl, endUrl] = [
        APPROACH_FILM_ASSETS.video,
        APPROACH_FILM_ASSETS.poster,
        APPROACH_FILM_ASSETS.end,
      ].map(url)
      return videoUrl && posterUrl && endUrl ? { videoUrl, posterUrl, endUrl } : undefined
    },

    async getAgents() {
      const { items } = await client.getEntries<AgentsSkeleton>({
        content_type: 'agents',
        limit: 1000,
      })
      return items
        .slice()
        .sort(byOrder)
        .map((entry): Agent => {
          const { firstName, lastName, title, bio } = entry.fields
          return {
            id: entry.sys.id,
            name: [firstName, lastName].filter(Boolean).join(' '),
            title: title ?? '',
            bio: paragraphs(bio ?? ''),
          }
        })
    },

    async getPillars() {
      const { items } = await client.getEntries<ProcessSkeleton>({
        content_type: 'process',
        limit: 1000,
        include: 2, // Pillar -> Photo -> image asset
      })
      return items
        .slice()
        .sort(byOrder)
        .filter((entry) => entry.fields.processType?.trim()) // A Pillar needs a name.
        .map((entry, index): Pillar => ({
          id: entry.sys.id,
          number: index + 1,
          name: entry.fields.processType.trim(),
          description: entry.fields.processDescription?.trim() ?? '',
          ...withHeaderPhoto(entry.fields.headerPhoto),
        }))
    },

    async getCaseStudies() {
      const items = await entriesOrNone(() =>
        client.getEntries<CaseStudySkeleton>({
          content_type: 'caseStudy',
          limit: 1000,
        })
      )
      return items
        .slice()
        .sort(
          (a, b) => (a.fields.sortOrder ?? Number.MAX_SAFE_INTEGER) - (b.fields.sortOrder ?? Number.MAX_SAFE_INTEGER)
        )
        .flatMap((entry): CaseStudy[] => {
          const f = entry.fields
          // A Case Study needs a slug and a published Client to be shown.
          if (!f.slug || !f.client?.fields?.name) return []
          const fallbackAlt = `${f.title}, ${f.client.fields.name}`
          return [
            {
              id: entry.sys.id,
              slug: f.slug,
              title: f.title,
              client: { id: f.client.sys.id, name: f.client.fields.name },
              summary: f.summary ?? '',
              body: f.body ? toBlocks(f.body.content as RichTextNode[], fallbackAlt) : [],
              heroMedia: f.heroMedia && toMedia(f.heroMedia, fallbackAlt),
              gallery: (f.gallery ?? []).flatMap((asset) => {
                const media = asset && toMedia(asset, fallbackAlt)
                return media ? [media] : []
              }),
              capabilities: f.capabilities ?? [],
              featured: f.featured ?? false,
              ...(f.result?.trim() && { result: f.result.trim() }),
            },
          ]
        })
    },

    async getClients() {
      const items = await entriesOrNone(() =>
        client.getEntries<ClientSkeleton>({ content_type: 'client', limit: 1000 })
      )
      return items
        .filter((entry) => entry.fields.name?.trim()) // A Client needs a name.
        .map((entry): Client => {
          const name = entry.fields.name.trim()
          // The logo stands for the Client, so its alt text is always the Client name.
          const logo = entry.fields.logo && toImage(entry.fields.logo, name, LOGO)
          return {
            id: entry.sys.id,
            name,
            showOnLogoWall: entry.fields.showOnLogoWall ?? false,
            ...(logo && { logo }),
          }
        })
    },

    async getWorkedWith() {
      const items = await entriesOrNone(() =>
        client.getEntries<WorkedWithSkeleton>({ content_type: 'workedWith', limit: 1000 })
      )
      return items
        .slice()
        .sort(byOrder)
        .map((entry) => entry.fields.name?.trim() ?? '')
        .filter(Boolean) // A name needs text.
    },

    async getPhotos() {
      const items = await entriesOrNone(() =>
        client.getEntries<PhotoSkeleton>({
          content_type: 'photo',
          order: ['sys.createdAt'],
          limit: 1000,
        })
      )
      return items.flatMap((entry) => {
        const photo = toPhoto(entry)
        return photo ? [photo] : []
      })
    },

    async getTestimonials() {
      const items = await entriesOrNone(() =>
        client.getEntries<TestimonialSkeleton>({
          content_type: 'testimonial',
          order: ['sys.createdAt'],
          limit: 1000,
          include: 2, // Testimonial -> Case Study -> its Client (to know the page exists)
        })
      )
      return items.flatMap((entry): Testimonial[] => {
        const f = entry.fields
        const quote = f.quote?.trim()
        const personName = f.personName?.trim()
        const personRole = f.personRole?.trim()
        const clientName = f.client?.fields?.name?.trim()
        // A Testimonial is shown only with all of its attribution.
        if (!quote || !personName || !personRole || !f.client || !clientName) return []
        const caseStudy = f.caseStudy?.fields
        // Link only to a Case Study that has a page: one with a slug and a published Client.
        const hasPage = Boolean(caseStudy?.slug && caseStudy.client?.fields?.name)
        return [
          {
            id: entry.sys.id,
            quote,
            personName,
            personRole,
            client: { id: f.client.sys.id, name: clientName },
            ...(hasPage && caseStudy && { caseStudy: { slug: caseStudy.slug, title: caseStudy.title } }),
          },
        ]
      })
    },
  }
}

/**
 * The entries a read returns, or none when the space does not have the content
 * type yet (until the owner runs contentful/content-types/), so the build still
 * succeeds. Any other error fails the build.
 */
async function entriesOrNone<T>(read: () => Promise<{ items: T[] }>): Promise<T[]> {
  try {
    return (await read()).items
  } catch (error) {
    if (isUnknownContentType(error)) return []
    throw error
  }
}

/** The Delivery API's 400 for a `content_type` the space does not have. */
function isUnknownContentType(error: unknown): boolean {
  const message = (error as { message?: unknown } | null)?.message
  return typeof message === 'string' && message.includes('unknownContentType')
}

/** A Case Study image (responsive WebP) or video. Undefined if the asset has no usable file. */
function toMedia(asset: DeliveredAsset, fallbackAlt: string): Media | undefined {
  const { file } = asset.fields
  if (!file?.url) return undefined
  const title = asset.fields.title?.trim()
  if (file.contentType?.startsWith('video/')) {
    return {
      kind: 'video',
      url: `https:${file.url}`,
      mimeType: file.contentType,
      title: title || fallbackAlt,
    }
  }
  const image = toImage(asset, describedAs(asset) || title || fallbackAlt, MEDIA)
  return image && { kind: 'image', image }
}

/** A Contentful rich-text node, typed only as far as the mapping below reads it. */
interface RichTextNode {
  nodeType: string
  data: { uri?: string; target?: DeliveredAsset }
  content?: RichTextNode[]
  value?: string
  marks?: Array<{ type: string }>
}

/** Maps rich-text block nodes to domain blocks, dropping anything unsupported. */
function toBlocks(nodes: RichTextNode[], fallbackAlt: string): RichTextBlock[] {
  return nodes.flatMap((node): RichTextBlock[] => {
    const children = node.content ?? []
    switch (node.nodeType) {
      case 'paragraph':
        return [{ kind: 'paragraph', content: toInlines(children) }]
      case 'heading-2':
      case 'heading-3':
        return [
          {
            kind: 'heading',
            level: node.nodeType === 'heading-2' ? 2 : 3,
            content: toInlines(children),
          },
        ]
      case 'ordered-list':
      case 'unordered-list':
        return [
          {
            kind: 'list',
            ordered: node.nodeType === 'ordered-list',
            items: children.map((item) => toBlocks(item.content ?? [], fallbackAlt)),
          },
        ]
      case 'blockquote':
        return [{ kind: 'quote', blocks: toBlocks(children, fallbackAlt) }]
      case 'hr':
        return [{ kind: 'rule' }]
      case 'embedded-asset-block': {
        const media = node.data.target && toMedia(node.data.target, fallbackAlt)
        return media ? [{ kind: 'media', media }] : []
      }
      default:
        return []
    }
  })
}

function toInlines(nodes: RichTextNode[]): RichTextInline[] {
  return nodes.flatMap((node): RichTextInline[] => {
    if (node.nodeType === 'text') {
      if (!node.value) return []
      const marks = new Set((node.marks ?? []).map((mark) => mark.type))
      return [
        {
          kind: 'text',
          text: node.value,
          ...(marks.has('bold') && { bold: true }),
          ...(marks.has('italic') && { italic: true }),
          ...(marks.has('underline') && { underline: true }),
        },
      ]
    }
    if (node.nodeType === 'hyperlink' && node.data.uri) {
      return [
        {
          kind: 'link',
          href: node.data.uri,
          content: toInlines(node.content ?? []),
        },
      ]
    }
    return []
  })
}

type PhotoEntry = Entry<PhotoSkeleton, 'WITHOUT_UNRESOLVABLE_LINKS'>

function withHeaderPhoto(link: PhotoEntry | undefined): {
  headerPhoto?: Photo
} {
  const photo = link && toPhoto(link)
  return photo ? { headerPhoto: photo } : {}
}

const PLACEMENTS: readonly PhotoPlacement[] = ['hero', 'sectionBreak', 'letsTalk', 'team', 'none']

/** A Photo entry as a domain Photo, or undefined if it is not ready to show. */
function toPhoto(entry: PhotoEntry): Photo | undefined {
  const { image, alt, kind, creditName, creditLink, placement, placementOrder } = entry.fields
  const altText = alt?.trim()
  const rendered = altText && image && toImage(image, altText, PHOTO)
  if (!rendered) return undefined
  const name = creditName?.trim()
  const url = creditLink?.trim()
  return {
    id: entry.sys.id,
    ...rendered,
    kind: kind === 'studio' ? 'studio' : 'atmosphere',
    // Photos from before 0005, or with an unknown value, are placed nowhere.
    placement: placement && PLACEMENTS.includes(placement) ? placement : 'none',
    ...(typeof placementOrder === 'number' && { placementOrder }),
    ...(name && { credit: { name, ...(url && { url }) } }),
  }
}

/** The asset's description, if an editor wrote one. */
function describedAs(asset: DeliveredAsset): string | undefined {
  return asset.fields.description?.trim() || undefined
}

/** An image asset as resized WebP renditions via the Contentful Images API. */
function toImage(asset: DeliveredAsset, alt: string, renditions: Renditions): Image | undefined {
  const { file } = asset.fields
  const size = file?.details?.image
  if (!file?.url || !size) return undefined
  const src = (w: number) => `https:${file.url}?w=${w}&fm=webp&q=${renditions.quality}`
  const largest = Math.min(size.width, renditions.maxWidth ?? Math.max(...renditions.widths))
  const widths = [...renditions.widths.filter((w) => w < largest), largest]
  const width = Math.min(renditions.defaultWidth ?? largest, size.width)
  return {
    url: src(width),
    alt,
    width,
    height: Math.round((size.height * width) / size.width),
    sources: widths.map((w) => ({ url: src(w), width: w })),
  }
}

/** Plain text split into paragraphs at blank lines. */
function paragraphs(text: string): string[] {
  return text
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
}
