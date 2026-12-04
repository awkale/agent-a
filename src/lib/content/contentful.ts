/**
 * Contentful content source. The ONLY file allowed to import the Contentful SDK.
 * Maps Contentful entries to domain types; nothing Contentful-shaped leaves this file.
 */
import {
  createClient,
  type Asset,
  type Entry,
  type EntryFieldTypes,
} from 'contentful'
import type {
  Agent,
  ContentSource,
  Image,
  Photo,
  PhotoKind,
  PhotoSource,
  Pillar,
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

/** Contentful type `photo` (contentful/content-types/0003-create-photo.cjs). */
interface PhotoSkeleton {
  contentTypeId: 'photo'
  fields: {
    image: EntryFieldTypes.AssetLink
    alt: EntryFieldTypes.Symbol
    kind: EntryFieldTypes.Symbol<PhotoKind>
    creditName: EntryFieldTypes.Symbol
    creditLink: EntryFieldTypes.Symbol
  }
}

const HEADSHOT_WIDTH = 800

/** Editor-defined `order` ascending; entries without one go last. */
function byOrder(
  a: { fields: { order?: number } },
  b: { fields: { order?: number } }
): number {
  return (
    (a.fields.order ?? Number.MAX_SAFE_INTEGER) -
    (b.fields.order ?? Number.MAX_SAFE_INTEGER)
  )
}

export function createContentfulSource(env: {
  spaceId: string | undefined
  accessToken: string | undefined
}): ContentSource {
  if (!env.spaceId || !env.accessToken) {
    throw new Error(
      'Contentful credentials missing: set CONTENTFUL_SPACE_ID and CONTENTFUL_ACCESS_TOKEN, ' +
        'or set CONTENT_SOURCE=fixtures to build from fixture content.'
    )
  }
  const client = createClient({
    space: env.spaceId,
    accessToken: env.accessToken,
  }).withoutUnresolvableLinks

  return {
    async getAgents() {
      const { items } = await client.getEntries<AgentsSkeleton>({
        content_type: 'agents',
        limit: 1000,
      })
      return items
        .slice()
        .sort(byOrder)
        .flatMap((entry): Agent[] => {
          const { firstName, lastName, title, bio, headshot } = entry.fields
          const name = [firstName, lastName].filter(Boolean).join(' ')
          const image =
            headshot && toImage(headshot, `${name}, headshot`, HEADSHOT_WIDTH)
          if (!image) return [] // An Agent without a headshot is not ready to show.
          return [
            {
              id: entry.sys.id,
              name,
              title: title ?? '',
              bio: bio ?? '',
              headshot: image,
            },
          ]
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
  }
}

/** Widths a Photo is offered at; the original's width caps the list. */
const PHOTO_WIDTHS = [640, 1024, 1600, 2400]

type PhotoEntry = Entry<PhotoSkeleton, 'WITHOUT_UNRESOLVABLE_LINKS'>

function withHeaderPhoto(link: PhotoEntry | undefined): {
  headerPhoto?: Photo
} {
  const photo = link && toPhoto(link)
  return photo ? { headerPhoto: photo } : {}
}

/** A Photo entry as a domain Photo, or undefined if it is not ready to show. */
function toPhoto(entry: PhotoEntry): Photo | undefined {
  const { image, alt, kind, creditName, creditLink } = entry.fields
  const file = image?.fields.file
  const size = file?.details.image
  const altText = alt?.trim()
  if (!file?.url || !size || !altText) return undefined
  const widths = [...PHOTO_WIDTHS.filter((w) => w < size.width), size.width]
  const sources: PhotoSource[] = widths.map((width) => ({
    url: `https:${file.url}?w=${width}&fm=webp&q=75`,
    width,
  }))
  const name = creditName?.trim()
  const url = creditLink?.trim()
  return {
    id: entry.sys.id,
    alt: altText,
    kind: kind === 'studio' ? 'studio' : 'atmosphere',
    sources,
    width: size.width,
    height: size.height,
    ...(name && { credit: { name, ...(url && { url }) } }),
  }
}

/** Builds a resized WebP via the Contentful Images API. */
function toImage(
  asset: Asset<'WITHOUT_UNRESOLVABLE_LINKS'>,
  fallbackAlt: string,
  maxWidth: number
): Image | undefined {
  const file = asset.fields.file
  const size = file?.details.image
  if (!file?.url || !size) return undefined
  const width = Math.min(maxWidth, size.width)
  const height = Math.round((size.height * width) / size.width)
  const description = asset.fields.description?.trim()
  return {
    url: `https:${file.url}?w=${width}&fm=webp&q=80`,
    alt: description || fallbackAlt,
    width,
    height,
  }
}
