/**
 * The pure half of the Work → Client / Case Study migration (AWK-94).
 * No I/O: the writer (migrate.ts) reads the space and the logo files, calls
 * planMigration, then prints or applies the plan.
 */

/** One old `work` entry, reduced to the fields the migration uses. */
export interface WorkEntry {
  id: string
  clientName: string
  description?: string
  category?: string
  exampleAssetIds: string[]
  order?: number
}

/** A Client logo file shipped with the migration. */
export interface Logo {
  fileName: string
  /** Display name for the Client this logo belongs to. */
  clientName: string
  /** Other spellings of the Client name used in Work entries. */
  aliases?: string[]
}

export interface MigrationInput {
  works: WorkEntry[]
  logos: Logo[]
  /**
   * Work client spellings to rename, keyed by the Work spelling (compared ignoring
   * case, accents, spacing and punctuation). Two spellings that map to the same name
   * become one Client.
   */
  clientNames?: Record<string, string>
  /** What the space already holds of the new model. */
  existing: {
    clients: { id: string; name: string }[]
    caseStudies: { id: string; slug: string }[]
    assetIds: string[]
  }
}

export interface PlannedLogoAsset {
  id: string
  title: string
  fileName: string
}

export interface PlannedClient {
  id: string
  name: string
  logoAssetId?: string
  showOnLogoWall: boolean
}

export interface PlannedCaseStudy {
  id: string
  sourceWorkId: string
  title: string
  slug: string
  clientId: string
  summary: string
  galleryAssetIds: string[]
  capabilities: string[]
  featured: boolean
  sortOrder: number
}

export interface MigrationPlan {
  logoAssets: PlannedLogoAsset[]
  clients: PlannedClient[]
  caseStudies: PlannedCaseStudy[]
  /** Things the owner should look at before (or after) a real run. */
  warnings: string[]
}

const stripAccents = (text: string) => text.normalize('NFKD').replace(/[̀-ͯ]/g, '')

/** Compares Client names ignoring case, accents, spacing and punctuation. */
const nameKey = (name: string) =>
  stripAccents(name)
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')

export const slugify = (text: string) =>
  stripAccents(text)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

/** Contentful entry and asset IDs are at most 64 characters. */
const derivedId = (prefix: string, text: string) => `${prefix}-${slugify(text)}`.slice(0, 64)

interface ClientDraft extends PlannedClient {
  alreadyExists: boolean
}

/**
 * Plans the logo assets, Clients and Case Studies to create from the old Work entries
 * and the repo's logo files. Everything already in the space is passed in `existing`
 * and left out of the plan, so re-running against a migrated space plans nothing.
 * IDs derive from the input (Client name, Work entry ID), so they are stable across runs.
 */
export function planMigration(input: MigrationInput): MigrationPlan {
  const { existing } = input
  const warnings: string[] = []
  const renames = new Map(Object.entries(input.clientNames ?? {}).map(([from, to]) => [nameKey(from), to]))
  const clientNameOf = (w: WorkEntry) => {
    const name = w.clientName.trim().replace(/\s+/g, ' ')
    return renames.get(nameKey(name)) ?? name
  }
  const works = [...input.works].sort(
    (a, b) => (a.order ?? Infinity) - (b.order ?? Infinity) || a.id.localeCompare(b.id)
  )

  // Clients: existing ones first, so new Case Studies link to them instead of duplicating.
  const clientsByKey = new Map<string, ClientDraft>()
  for (const client of existing.clients) {
    clientsByKey.set(nameKey(client.name), { ...client, showOnLogoWall: false, alreadyExists: true })
  }
  for (const w of works) {
    const name = clientNameOf(w)
    const key = nameKey(name)
    if (!clientsByKey.has(key)) {
      clientsByKey.set(key, {
        id: derivedId('client', name),
        name,
        showOnLogoWall: false,
        alreadyExists: false,
      })
    }
  }

  // Logos: each goes on the Client it names; unmatched logos become logo-wall-only Clients.
  const logoAssets: PlannedLogoAsset[] = []
  for (const logo of input.logos) {
    const asset = {
      id: derivedId('clientLogo', logo.clientName),
      title: `${logo.clientName} logo`,
      fileName: logo.fileName,
    }
    logoAssets.push(asset)
    const keys = [logo.clientName, ...(logo.aliases ?? [])].map(nameKey)
    const matched = [...clientsByKey.entries()].filter(([key]) => keys.includes(key)).map(([, client]) => client)
    if (matched.length === 0) {
      clientsByKey.set(keys[0], {
        id: derivedId('client', logo.clientName),
        name: logo.clientName,
        logoAssetId: asset.id,
        showOnLogoWall: true,
        alreadyExists: false,
      })
    }
    for (const client of matched) {
      client.logoAssetId = asset.id
      client.showOnLogoWall = true
      if (client.alreadyExists && client.id !== derivedId('client', client.name)) {
        warnings.push(
          `Client "${client.name}" (${client.id}) was not created by this migration; check it has the logo asset ${asset.id}.`
        )
      }
    }
  }

  // Case Studies: one per Work entry, skipping those already migrated.
  const takenSlugs = new Set(existing.caseStudies.map((cs) => cs.slug))
  const uniqueSlug = (base: string) => {
    let slug = base
    for (let n = 2; takenSlugs.has(slug); n++) slug = `${base}-${n}`
    takenSlugs.add(slug)
    return slug
  }
  const existingCaseStudyIds = new Set(existing.caseStudies.map((cs) => cs.id))

  // Work entries with no order go after every ordered one, keeping their sorted position.
  const maxOrder = Math.max(0, ...works.map((w) => w.order ?? 0))
  const sortOrderOf = new Map(
    works.filter((w) => w.order === undefined).map((w, i) => [w.id, maxOrder + 1 + i] as const)
  )

  const caseStudies: PlannedCaseStudy[] = []
  const worksToMigrate = works.filter((w) => !existingCaseStudyIds.has(`caseStudy-${w.id}`))
  for (const w of worksToMigrate) {
    const id = `caseStudy-${w.id}`

    const client = clientsByKey.get(nameKey(clientNameOf(w)))!
    const category = w.category?.trim() || undefined
    // A placeholder title that says whose work it is; editors rewrite it after migrating.
    const title = category ? `${client.name}: ${category}` : client.name
    const baseSlug = slugify(category ? `${client.name} ${category}` : client.name)
    let summary = w.description?.trim() ?? ''
    if (!summary) {
      summary = title
      warnings.push(
        `Work ${w.id} (${client.name}) has no description; summary set to "${title}". Edit it in Contentful.`
      )
    }
    caseStudies.push({
      id,
      sourceWorkId: w.id,
      title,
      slug: uniqueSlug(baseSlug),
      clientId: client.id,
      summary,
      galleryAssetIds: w.exampleAssetIds,
      capabilities: category ? [category] : [],
      featured: false,
      sortOrder: w.order ?? sortOrderOf.get(w.id)!,
    })
  }

  const existingAssetIds = new Set(existing.assetIds)
  return {
    logoAssets: logoAssets.filter((asset) => !existingAssetIds.has(asset.id)),
    clients: [...clientsByKey.values()]
      .filter((client) => !client.alreadyExists)
      .map(({ alreadyExists: _alreadyExists, ...client }) => client),
    caseStudies,
    warnings,
  }
}
