import { readdirSync } from 'node:fs'

import { describe, expect, it } from 'vitest'

import exportFile from './fixtures/work-export.json'
import logos from './logos/logos.json'
import { migrationInputFrom, snapshotFromExport, type SpaceSnapshot } from './space'
import { planMigration } from './transform'

const LOGO_DIR = new URL('./logos/', import.meta.url)

describe('the shipped logo manifest', () => {
  it('lists exactly the 18 logo files in the folder', () => {
    const files = readdirSync(LOGO_DIR).filter((f) => f.endsWith('.png'))

    expect(files).toHaveLength(18)
    expect(logos.map((l) => l.fileName).sort()).toEqual(files.sort())
  })
})

describe('planning from a Contentful export', () => {
  const plan = () => {
    const { input, skipped } = migrationInputFrom(snapshotFromExport(exportFile))
    return { plan: planMigration({ ...input, logos }), skipped }
  }

  it('plans one Case Study per published Work entry and skips drafts', () => {
    const { plan: p, skipped } = plan()

    expect(p.caseStudies.map((cs) => [cs.sourceWorkId, cs.slug])).toEqual([
      ['4kWorkCaptain1', 'captain-morgan-innovation'],
      ['4kWorkCaptain2', 'captain-morgan-packaging'],
      ['4kWorkJohnnie', 'johnnie-walker-brand-strategy'],
      ['4kWorkStarboard', 'starboard'],
    ])
    expect(skipped).toEqual(['4kWorkDraft (Unpublished Brand): not published'])
  })

  it('reads the category from a linked entry and examples from asset links', () => {
    const johnnie = plan().plan.caseStudies.find((cs) => cs.sourceWorkId === '4kWorkJohnnie')

    expect(johnnie).toMatchObject({
      title: 'Johnnie Walker: Brand Strategy',
      capabilities: ['Brand Strategy'],
      galleryAssetIds: ['assetJohnnieBoard'],
      summary: 'Keep walking, reframed for a new generation.',
      sortOrder: 3,
    })
  })

  it('puts all 18 logos on Clients', () => {
    const { plan: p } = plan()

    expect(p.logoAssets).toHaveLength(18)
    const logoIdsOnClients = p.clients.flatMap((c) => (c.logoAssetId ? [c.logoAssetId] : []))
    expect(new Set(logoIdsOnClients)).toEqual(new Set(p.logoAssets.map((a) => a.id)))
    expect(p.clients.find((c) => c.name === 'Starboard')).toMatchObject({
      logoAssetId: 'clientLogo-starboard-cruise-services',
      showOnLogoWall: true,
    })
  })

  it('plans nothing once the planned entries exist in the space', () => {
    const { plan: first } = plan()
    const migrated: SpaceSnapshot = snapshotFromExport({
      ...exportFile,
      entries: [
        ...exportFile.entries,
        ...first.clients.map((c) => ({
          sys: { id: c.id, publishedVersion: 1, contentType: { sys: { id: 'client' } } },
          fields: { name: { 'en-US': c.name } },
        })),
        ...first.caseStudies.map((cs) => ({
          sys: { id: cs.id, publishedVersion: 1, contentType: { sys: { id: 'caseStudy' } } },
          fields: { slug: { 'en-US': cs.slug } },
        })),
      ],
      assets: [...exportFile.assets, ...first.logoAssets.map((a) => ({ sys: { id: a.id }, fields: {} }))],
    })

    const { input } = migrationInputFrom(migrated)
    const second = planMigration({ ...input, logos })

    expect(second.logoAssets).toEqual([])
    expect(second.clients).toEqual([])
    expect(second.caseStudies).toEqual([])
  })

  it('decodes HTML entities stored in old Work text fields', () => {
    const snapshot = snapshotFromExport(exportFile)
    const captain = snapshot.entries.find((e) => e.sys.id === '4kWorkCaptain1')!
    const entityEntry = {
      ...captain,
      fields: {
        ...captain.fields,
        clientName: { 'en-US': 'Ben &amp; Jerry&#8217;s' },
        category: { 'en-US': 'Insights &amp; Strategy' },
        description: { 'en-US': 'Fast &lt;and&gt; &quot;fun&quot; &#x2014; done' },
      },
    }
    const { input } = migrationInputFrom({ ...snapshot, entries: [entityEntry] })

    expect(input.works[0]).toMatchObject({
      clientName: 'Ben & Jerry’s',
      category: 'Insights & Strategy',
      description: 'Fast <and> "fun" — done',
    })
  })
})
