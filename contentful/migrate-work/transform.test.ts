import { describe, expect, it } from 'vitest'

import { planMigration, type MigrationInput, type WorkEntry } from './transform'

const work = (overrides: Partial<WorkEntry> & Pick<WorkEntry, 'id' | 'clientName'>): WorkEntry => ({
  description: 'A description.',
  category: 'Brand Strategy',
  exampleAssetIds: [],
  order: 0,
  ...overrides,
})

const input = (overrides: Partial<MigrationInput> = {}): MigrationInput => ({
  works: [],
  logos: [],
  existing: { clients: [], caseStudies: [], assetIds: [] },
  ...overrides,
})

describe('planMigration', () => {
  it('turns two Work entries for one client into one Client and two Case Studies', () => {
    const plan = planMigration(
      input({
        works: [
          work({ id: 'w1', clientName: 'Captain Morgan', category: 'Innovation', order: 1 }),
          work({ id: 'w2', clientName: ' captain  morgan ', category: 'Packaging', order: 2 }),
        ],
      })
    )

    expect(plan.clients.map((c) => c.name)).toEqual(['Captain Morgan'])
    expect(plan.caseStudies).toHaveLength(2)
    const clientId = plan.clients[0].id
    expect(plan.caseStudies.map((cs) => cs.clientId)).toEqual([clientId, clientId])
  })

  it('puts a logo on the Client whose Work name matches it, including by alias', () => {
    const plan = planMigration(
      input({
        works: [
          work({ id: 'w1', clientName: 'Samuel Adams' }),
          work({ id: 'w2', clientName: 'Diageo / Johnnie Walker' }),
        ],
        logos: [
          { fileName: 'AgentA-SamuelAdams.png', clientName: 'Samuel Adams' },
          {
            fileName: 'AgentA-johnnieWalker.png',
            clientName: 'Johnnie Walker',
            aliases: ['Diageo / Johnnie Walker'],
          },
        ],
      })
    )

    expect(plan.clients).toEqual([
      {
        id: 'client-samuel-adams',
        name: 'Samuel Adams',
        logoAssetId: 'clientLogo-samuel-adams',
        showOnLogoWall: true,
      },
      {
        id: 'client-diageo-johnnie-walker',
        name: 'Diageo / Johnnie Walker',
        logoAssetId: 'clientLogo-johnnie-walker',
        showOnLogoWall: true,
      },
    ])
    expect(plan.logoAssets).toEqual([
      { id: 'clientLogo-samuel-adams', title: 'Samuel Adams logo', fileName: 'AgentA-SamuelAdams.png' },
      { id: 'clientLogo-johnnie-walker', title: 'Johnnie Walker logo', fileName: 'AgentA-johnnieWalker.png' },
    ])
  })

  it('turns a logo with no Work entry into a logo-wall-only Client', () => {
    const plan = planMigration(
      input({
        works: [work({ id: 'w1', clientName: 'Etsy' })],
        logos: [
          { fileName: 'AgentA-etsy.png', clientName: 'Etsy' },
          { fileName: 'AgentA-xerox.png', clientName: 'Xerox' },
        ],
      })
    )

    const xerox = plan.clients.find((c) => c.name === 'Xerox')
    expect(xerox).toEqual({
      id: 'client-xerox',
      name: 'Xerox',
      logoAssetId: 'clientLogo-xerox',
      showOnLogoWall: true,
    })
    expect(plan.caseStudies.filter((cs) => cs.clientId === 'client-xerox')).toEqual([])
    expect(plan.caseStudies).toHaveLength(1)
  })

  it('titles a Case Study "<Client>: <category>" by default, for editors to rewrite', () => {
    const plan = planMigration(input({ works: [work({ id: 'w1', clientName: 'Etsy', category: 'Brand Strategy' })] }))

    expect(plan.caseStudies[0]).toMatchObject({
      title: 'Etsy: Brand Strategy',
      slug: 'etsy-brand-strategy',
      capabilities: ['Brand Strategy'],
    })
  })

  it('maps description to summary, examples to gallery and category to a capability', () => {
    const plan = planMigration(
      input({
        works: [
          work({
            id: '3xYzWork',
            clientName: 'Dogfish Head',
            description: 'Off-centered ales for off-centered people.',
            category: 'Brand Identity',
            exampleAssetIds: ['img1', 'vid1', 'img2'],
            order: 4,
          }),
        ],
      })
    )

    expect(plan.caseStudies).toEqual([
      {
        id: 'caseStudy-3xYzWork',
        sourceWorkId: '3xYzWork',
        title: 'Dogfish Head: Brand Identity',
        slug: 'dogfish-head-brand-identity',
        clientId: 'client-dogfish-head',
        summary: 'Off-centered ales for off-centered people.',
        galleryAssetIds: ['img1', 'vid1', 'img2'],
        capabilities: ['Brand Identity'],
        featured: false,
        sortOrder: 4,
      },
    ])
  })

  it('titles a Case Study with no category after its Client, with no capabilities', () => {
    const plan = planMigration(
      input({ works: [work({ id: 'w1', clientName: 'Rémy Cointreau', category: undefined })] })
    )

    expect(plan.caseStudies[0]).toMatchObject({
      title: 'Rémy Cointreau',
      slug: 'remy-cointreau',
      capabilities: [],
    })
  })

  it('falls back to the title as summary when the description is empty, and warns', () => {
    const plan = planMigration(
      input({ works: [work({ id: 'w1', clientName: 'Coty', category: 'Innovation', description: '  ' })] })
    )

    expect(plan.caseStudies[0].summary).toBe('Coty: Innovation')
    expect(plan.warnings).toEqual([
      'Work w1 (Coty) has no description; summary set to "Coty: Innovation". Edit it in Contentful.',
    ])
  })

  it('gives colliding slugs a numeric suffix, by sort order', () => {
    const plan = planMigration(
      input({
        works: [
          work({ id: 'b', clientName: 'Avon', category: 'Innovation', order: 2 }),
          work({ id: 'a', clientName: 'Avon', category: 'Innovation', order: 1 }),
          work({ id: 'c', clientName: 'Avon', category: 'Innovation', order: 3 }),
        ],
      })
    )

    const slugById = Object.fromEntries(plan.caseStudies.map((cs) => [cs.sourceWorkId, cs.slug]))
    expect(slugById).toEqual({ a: 'avon-innovation', b: 'avon-innovation-2', c: 'avon-innovation-3' })
  })

  it('produces the same plan whatever order the Work entries arrive in', () => {
    const works = [
      work({ id: 'w1', clientName: 'Avon', category: 'Innovation', order: 1 }),
      work({ id: 'w2', clientName: 'Avon', category: 'Innovation', order: 2 }),
      work({ id: 'w3', clientName: 'Etsy', order: 3 }),
    ]
    const first = planMigration(input({ works }))
    const second = planMigration(input({ works: [...works].reverse() }))

    expect(second).toEqual(first)
  })

  it('plans nothing when run against an already-migrated space', () => {
    const migrationInput = input({
      works: [
        work({ id: 'w1', clientName: 'Avon', category: 'Innovation', order: 1 }),
        work({ id: 'w2', clientName: 'Avon', category: 'Innovation', order: 2 }),
        work({ id: 'w3', clientName: 'Etsy', order: 3 }),
      ],
      logos: [
        { fileName: 'AgentA-avon.png', clientName: 'Avon' },
        { fileName: 'AgentA-xerox.png', clientName: 'Xerox' },
      ],
    })
    const firstRun = planMigration(migrationInput)

    const rerun = planMigration({
      ...migrationInput,
      existing: {
        clients: firstRun.clients.map(({ id, name }) => ({ id, name })),
        caseStudies: firstRun.caseStudies.map(({ id, slug }) => ({ id, slug })),
        assetIds: firstRun.logoAssets.map(({ id }) => id),
      },
    })

    expect(rerun.logoAssets).toEqual([])
    expect(rerun.clients).toEqual([])
    expect(rerun.caseStudies).toEqual([])
  })

  it('links new Case Studies to a Client an editor already created, and avoids taken slugs', () => {
    const plan = planMigration(
      input({
        works: [work({ id: 'w1', clientName: 'Avon', category: 'Innovation' })],
        existing: {
          clients: [{ id: 'editorMadeAvon', name: 'AVON' }],
          caseStudies: [{ id: 'editorMadeCaseStudy', slug: 'avon-innovation' }],
          assetIds: [],
        },
      })
    )

    expect(plan.clients).toEqual([])
    expect(plan.caseStudies[0]).toMatchObject({ clientId: 'editorMadeAvon', slug: 'avon-innovation-2' })
  })

  it('keeps a Client without a logo off the logo wall', () => {
    const plan = planMigration(input({ works: [work({ id: 'w1', clientName: 'Nobody Inc' })] }))

    expect(plan.clients).toEqual([{ id: 'client-nobody-inc', name: 'Nobody Inc', showOnLogoWall: false }])
  })

  it('renames and merges Clients through the client name map', () => {
    const plan = planMigration(
      input({
        works: [
          work({ id: 'w1', clientName: 'Diageo', category: 'New Products', order: 1 }),
          work({ id: 'w2', clientName: 'Diageo Innovation', category: 'Innovation', order: 2 }),
          work({ id: 'w3', clientName: 'Unicef', order: 3 }),
          work({ id: 'w4', clientName: 'LVMH/ Starboard', order: 4 }),
        ],
        logos: [{ fileName: 's.png', clientName: 'Starboard Cruise Services', aliases: ['Starboard'] }],
        clientNames: {
          'Diageo Innovation': 'Diageo',
          unicef: 'UNICEF',
          'LVMH/ Starboard': 'Starboard Cruise Services',
        },
      })
    )
    expect(plan.clients.map((c) => c.name).sort()).toEqual(['Diageo', 'Starboard Cruise Services', 'UNICEF'])
    const diageo = plan.clients.find((c) => c.name === 'Diageo')!
    expect(plan.caseStudies.filter((cs) => cs.clientId === diageo.id)).toHaveLength(2)
    expect(plan.caseStudies.find((cs) => cs.sourceWorkId === 'w3')!.title).toBe('UNICEF: Brand Strategy')
    const starboard = plan.clients.find((c) => c.name === 'Starboard Cruise Services')!
    expect(starboard.showOnLogoWall).toBe(true)
    expect(plan.caseStudies.find((cs) => cs.sourceWorkId === 'w4')!.clientId).toBe(starboard.id)
  })

  it('sorts Work entries with no order after the ordered ones', () => {
    const plan = planMigration(
      input({
        works: [
          work({ id: 'a', clientName: 'A', order: undefined }),
          work({ id: 'b', clientName: 'B', order: 2 }),
          work({ id: 'c', clientName: 'C', order: 1 }),
          work({ id: 'd', clientName: 'D', order: undefined }),
        ],
      })
    )
    const byWork = Object.fromEntries(plan.caseStudies.map((cs) => [cs.sourceWorkId, cs.sortOrder]))
    expect(byWork).toEqual({ c: 1, b: 2, a: 3, d: 4 })
  })
})
