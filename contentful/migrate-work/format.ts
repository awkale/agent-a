import type { MigrationPlan } from './transform'

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

/** Human-readable dry-run report of a migration plan. */
export function formatPlan(plan: MigrationPlan, skipped: string[]): string {
  const lines: string[] = []
  const total = plan.logoAssets.length + plan.clients.length + plan.caseStudies.length

  if (total === 0) {
    lines.push('Nothing to create: the space is already migrated.')
  } else {
    lines.push(
      `Planned: ${count(plan.logoAssets.length, 'logo asset', 'logo assets')}, ` +
        `${count(plan.clients.length, 'Client', 'Clients')}, ` +
        `${count(plan.caseStudies.length, 'Case Study', 'Case Studies')}.`,
    )
  }

  if (plan.logoAssets.length) {
    lines.push('', 'Logo assets:')
    for (const a of plan.logoAssets) lines.push(`  + ${a.id}  ← logos/${a.fileName}`)
  }

  if (plan.clients.length) {
    lines.push('', 'Clients:')
    for (const c of plan.clients) {
      const logo = c.logoAssetId ? `logo ${c.logoAssetId}` : 'no logo'
      const wall = c.showOnLogoWall ? 'on logo wall' : 'not on logo wall'
      lines.push(`  + ${c.id}  "${c.name}"  (${logo}, ${wall})`)
    }
    if (plan.clients.some((c) => !c.logoAssetId)) {
      lines.push(
        '  Clients with no logo: if one should match a logo file, add its Work spelling to that',
        '  logo\'s "aliases" in logos/logos.json and dry-run again.',
      )
    }
  }

  if (plan.caseStudies.length) {
    lines.push('', 'Case Studies:')
    for (const cs of plan.caseStudies) {
      lines.push(
        `  + ${cs.id}  /work/${cs.slug}  "${cs.title}"  client ${cs.clientId}`,
        `      from Work ${cs.sourceWorkId}; sortOrder ${cs.sortOrder}; ` +
          `capabilities [${cs.capabilities.join(', ')}]; ${count(cs.galleryAssetIds.length, 'gallery item', 'gallery items')}`,
      )
    }
  }

  if (skipped.length) {
    lines.push('', 'Work entries not migrated:')
    for (const s of skipped) lines.push(`  - ${s}`)
  }

  if (plan.warnings.length) {
    lines.push('', 'Warnings:')
    for (const w of plan.warnings) lines.push(`  ! ${w}`)
  }

  return lines.join('\n')
}
