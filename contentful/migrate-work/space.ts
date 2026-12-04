/**
 * Turns raw Contentful data (a `contentful space export` file, or entries fetched
 * with the Management API) into the transform's input. Pure: no network, no files.
 */
import type { MigrationInput, WorkEntry } from './transform'

type Localized = Record<string, unknown>

/** An entry as the Management API and `contentful space export` both return it. */
export interface RawEntry {
  sys: {
    id: string
    publishedVersion?: number
    archivedVersion?: number
    contentType: { sys: { id: string } }
  }
  fields: Record<string, Localized | undefined>
}

export interface SpaceSnapshot {
  locale: string
  entries: RawEntry[]
  assetIds: string[]
}

interface ExportFile {
  locales?: { code: string; default?: boolean }[]
  entries?: RawEntry[]
  assets?: { sys: { id: string } }[]
}

export const OLD_WORK_TYPE = 'work'
export const CLIENT_TYPE = 'client'
export const CASE_STUDY_TYPE = 'caseStudy'

export function snapshotFromExport(file: ExportFile): SpaceSnapshot {
  return {
    locale: file.locales?.find((l) => l.default)?.code ?? 'en-US',
    entries: file.entries ?? [],
    assetIds: (file.assets ?? []).map((a) => a.sys.id),
  }
}

interface Link {
  sys: { id: string }
}
const isLink = (value: unknown): value is Link => typeof value === 'object' && value !== null && 'sys' in value

/**
 * Builds the transform input from a snapshot. Only published, non-archived Work
 * entries are migrated (those are what the live Gatsby site shows); the rest are
 * returned in `skipped` so the dry run can list them.
 */
export function migrationInputFrom(snapshot: SpaceSnapshot): {
  input: Omit<MigrationInput, 'logos'>
  skipped: string[]
} {
  const { locale } = snapshot
  const byId = new Map(snapshot.entries.map((e) => [e.sys.id, e]))
  const field = (entry: RawEntry, name: string): unknown => entry.fields[name]?.[locale]
  const text = (entry: RawEntry, name: string) => {
    const value = field(entry, name)
    return typeof value === 'string' ? decodeEntities(value) : undefined
  }
  const ofType = (type: string) => snapshot.entries.filter((e) => e.sys.contentType.sys.id === type)

  // `category` was read in Gatsby as `category { category }`: either a long text
  // field or a link to an entry with a `category` field. Accept both.
  const category = (entry: RawEntry) => {
    const value = field(entry, 'category')
    if (typeof value === 'string') return decodeEntities(value)
    if (isLink(value)) {
      const linked = byId.get(value.sys.id)
      return linked && (text(linked, 'category') ?? text(linked, 'name') ?? text(linked, 'title'))
    }
    return undefined
  }

  const works: WorkEntry[] = []
  const skipped: string[] = []
  for (const entry of ofType(OLD_WORK_TYPE)) {
    const clientName = text(entry, 'clientName')?.trim()
    const label = `${entry.sys.id} (${clientName ?? 'no client name'})`
    if (!entry.sys.publishedVersion || entry.sys.archivedVersion) {
      skipped.push(`${label}: not published`)
    } else if (!clientName) {
      skipped.push(`${label}: no client name`)
    } else {
      const examples = field(entry, 'examples')
      const order = field(entry, 'order')
      works.push({
        id: entry.sys.id,
        clientName,
        description: text(entry, 'description'),
        category: category(entry),
        exampleAssetIds: Array.isArray(examples) ? examples.filter(isLink).map((l) => l.sys.id) : [],
        order: typeof order === 'number' ? order : undefined,
      })
    }
  }

  return {
    input: {
      works,
      existing: {
        clients: ofType(CLIENT_TYPE).map((e) => ({ id: e.sys.id, name: text(e, 'name') ?? '' })),
        caseStudies: ofType(CASE_STUDY_TYPE).map((e) => ({ id: e.sys.id, slug: text(e, 'slug') ?? '' })),
        assetIds: snapshot.assetIds,
      },
    },
    skipped,
  }
}

const NAMED_ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0' }

/** Old Work text was saved with HTML entities (e.g. `Insights &amp; Strategy`); store plain text. */
export function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#[0-9]+|[a-z]+);/gi, (match, entity: string) => {
    if (entity[0] === '#') {
      const code =
        entity[1] === 'x' || entity[1] === 'X' ? parseInt(entity.slice(2), 16) : parseInt(entity.slice(1), 10)
      return Number.isNaN(code) ? match : String.fromCodePoint(code)
    }
    return NAMED_ENTITIES[entity.toLowerCase()] ?? match
  })
}
