import { describe, expect, it } from 'vitest'
import { formatPlan } from './format'
import type { MigrationPlan } from './transform'

const empty: MigrationPlan = { logoAssets: [], clients: [], caseStudies: [], warnings: [] }

describe('formatPlan (dry run output)', () => {
  it('lists every planned Client and Case Study', () => {
    const output = formatPlan(
      {
        logoAssets: [{ id: 'clientLogo-xerox', title: 'Xerox logo', fileName: 'AgentA-xerox.png' }],
        clients: [
          { id: 'client-xerox', name: 'Xerox', logoAssetId: 'clientLogo-xerox', showOnLogoWall: true },
          { id: 'client-acme', name: 'Acme', showOnLogoWall: false },
        ],
        caseStudies: [
          {
            id: 'caseStudy-w1',
            sourceWorkId: 'w1',
            title: 'Innovation',
            slug: 'acme-innovation',
            clientId: 'client-acme',
            summary: 'Summary.',
            galleryAssetIds: ['a1', 'a2'],
            capabilities: ['Innovation'],
            featured: false,
            sortOrder: 1,
          },
        ],
        warnings: ['Check this.'],
      },
      ['w9 (Draft Co): not published'],
    )

    expect(output).toContain('1 logo asset, 2 Clients, 1 Case Study')
    expect(output).toContain('AgentA-xerox.png')
    expect(output).toContain('Xerox')
    expect(output).toContain('Acme')
    expect(output).toContain('acme-innovation')
    expect(output).toContain('Check this.')
    expect(output).toContain('w9 (Draft Co): not published')
  })

  it('says there is nothing to do when the plan is empty', () => {
    expect(formatPlan(empty, [])).toContain('Nothing to create')
  })
})
