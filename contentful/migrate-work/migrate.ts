/**
 * The thin writer for the Work → Client / Case Study migration (AWK-94).
 *
 *   tsx contentful/migrate-work/migrate.ts --export <file>   dry run from a space export (no credentials)
 *   tsx contentful/migrate-work/migrate.ts                   dry run against the space (reads only)
 *   tsx contentful/migrate-work/migrate.ts --apply           creates and publishes the planned entries
 *
 * Space access comes from the environment only: CONTENTFUL_SPACE_ID,
 * CONTENTFUL_MANAGEMENT_TOKEN and optionally CONTENTFUL_ENVIRONMENT (default "master").
 * See README.md.
 */
import { createReadStream, readFileSync } from 'node:fs'
import { extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { createClient, fetchAll, type PlainClientAPI } from 'contentful-management'

import { formatPlan } from './format'
import {
  CASE_STUDY_TYPE,
  CLIENT_TYPE,
  migrationInputFrom,
  snapshotFromExport,
  type RawEntry,
  type SpaceSnapshot,
} from './space'
import { planMigration, type Logo, type MigrationPlan } from './transform'

const LOGO_DIR = fileURLToPath(new URL('./logos/', import.meta.url))
const logos: Logo[] = JSON.parse(readFileSync(join(LOGO_DIR, 'logos.json'), 'utf8'))
/** Work client spellings to rename or merge (owner decisions); see README. */
const clientNames: Record<string, string> = JSON.parse(
  readFileSync(fileURLToPath(new URL('./client-names.json', import.meta.url)), 'utf8')
)

const MIME_TYPES: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
}

async function snapshotFromSpace(client: PlainClientAPI): Promise<SpaceSnapshot> {
  const locales = await client.locale.getMany({ query: { limit: 100 } })
  const entries = await fetchAll(({ query }) => client.entry.getMany({ query }), { query: { limit: 200 } })
  const assets = await fetchAll(({ query }) => client.asset.getMany({ query }), {
    query: { limit: 500, select: 'sys.id' },
  })
  return {
    locale: locales.items.find((l) => l.default)?.code ?? 'en-US',
    entries: entries as unknown as RawEntry[],
    assetIds: assets.map((a) => a.sys.id),
  }
}

const link = (linkType: 'Entry' | 'Asset', id: string) => ({
  sys: { type: 'Link' as const, linkType, id },
})

async function applyPlan(client: PlainClientAPI, plan: MigrationPlan, locale: string) {
  const l = <T>(value: T) => ({ [locale]: value })

  for (const asset of plan.logoAssets) {
    const upload = await client.upload.create({}, { file: createReadStream(join(LOGO_DIR, asset.fileName)) })
    const draft = await client.asset.createWithId(
      { assetId: asset.id },
      {
        fields: {
          title: l(asset.title),
          file: l({
            fileName: asset.fileName,
            contentType: MIME_TYPES[extname(asset.fileName).toLowerCase()] ?? 'application/octet-stream',
            uploadFrom: { sys: { type: 'Link', linkType: 'Upload', id: upload.sys.id } },
          }),
        },
      }
    )
    const processed = await client.asset.processForAllLocales({}, draft)
    await client.asset.publish({ assetId: asset.id }, processed)
    console.log(`  published asset ${asset.id}`)
  }

  for (const c of plan.clients) {
    const fields: Record<string, unknown> = {
      name: l(c.name),
      showOnLogoWall: l(c.showOnLogoWall),
    }
    if (c.logoAssetId) fields.logo = l(link('Asset', c.logoAssetId))
    const entry = await client.entry.createWithId({ entryId: c.id, contentTypeId: CLIENT_TYPE }, { fields })
    await client.entry.publish({ entryId: c.id }, entry)
    console.log(`  published client ${c.id}`)
  }

  for (const cs of plan.caseStudies) {
    const fields: Record<string, unknown> = {
      title: l(cs.title),
      slug: l(cs.slug),
      client: l(link('Entry', cs.clientId)),
      summary: l(cs.summary),
      gallery: l(cs.galleryAssetIds.map((id) => link('Asset', id))),
      capabilities: l(cs.capabilities),
      featured: l(cs.featured),
      sortOrder: l(cs.sortOrder),
    }
    const entry = await client.entry.createWithId({ entryId: cs.id, contentTypeId: CASE_STUDY_TYPE }, { fields })
    await client.entry.publish({ entryId: cs.id }, entry)
    console.log(`  published case study ${cs.id}`)
  }
}

/** Migration entries left in draft (e.g. by an interrupted run): re-runs skip them, so say so. */
function draftsFromEarlierRuns(snapshot: SpaceSnapshot) {
  return snapshot.entries
    .filter((e) => [CLIENT_TYPE, CASE_STUDY_TYPE].includes(e.sys.contentType.sys.id))
    .filter((e) => !e.sys.publishedVersion)
    .map((e) => `${e.sys.contentType.sys.id} ${e.sys.id} exists but is not published; publish it in Contentful.`)
}

async function main() {
  const args = process.argv.slice(2)
  const exportIndex = args.indexOf('--export')
  const values = {
    export: exportIndex >= 0 ? args[exportIndex + 1] : undefined,
    apply: args.includes('--apply'),
  }
  if (exportIndex >= 0 && !values.export) throw new Error('--export needs a file path.')

  if (values.export && values.apply) {
    throw new Error('--apply writes to a real space; it cannot be combined with --export.')
  }

  let snapshot: SpaceSnapshot
  let client: PlainClientAPI | undefined
  if (values.export) {
    snapshot = snapshotFromExport(JSON.parse(readFileSync(values.export, 'utf8')))
    console.log(`Dry run from export file ${values.export}. Nothing will be written.\n`)
  } else {
    const spaceId = process.env.CONTENTFUL_SPACE_ID
    const accessToken = process.env.CONTENTFUL_MANAGEMENT_TOKEN
    const environmentId = process.env.CONTENTFUL_ENVIRONMENT ?? 'master'
    if (!spaceId || !accessToken) {
      throw new Error(
        'Set CONTENTFUL_SPACE_ID and CONTENTFUL_MANAGEMENT_TOKEN in your shell (never commit them), or pass --export <file>.'
      )
    }
    client = createClient({ accessToken }, { type: 'plain', defaults: { spaceId, environmentId } })
    snapshot = await snapshotFromSpace(client)
    console.log(
      `${values.apply ? 'REAL RUN' : 'Dry run (read only)'} against space ${spaceId}, environment ${environmentId}.\n`
    )
  }

  const { input, skipped } = migrationInputFrom(snapshot)
  const plan = planMigration({ ...input, logos, clientNames })
  plan.warnings.push(...draftsFromEarlierRuns(snapshot))
  console.log(formatPlan(plan, skipped))

  if (!values.apply) {
    console.log('\nDry run: nothing was written. Re-run with --apply to create these entries.')
    return
  }
  await applyPlan(client!, plan, snapshot.locale)
  console.log('\nDone. Run the dry run again: it should plan nothing.')
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
})
