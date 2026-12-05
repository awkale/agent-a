// Review fix on AWK-92: a required alt text for each Agent's headshot, written by an editor.
// Edits the existing `agents` type, which the live Gatsby site also reads. The change is additive:
// Gatsby ignores the new field. Existing entries are seeded so they stay valid and publishable:
// from the headshot asset's description if it has one, else "<firstName> <lastName>, headshot".
// Run with contentful-migration (see contentful/README.md). Not applied to the live space by the build.
module.exports = function addAgentHeadshotAlt(migration, context) {
  const agents = migration.editContentType('agents')

  agents
    .createField('headshotAlt')
    .name('Headshot alt text')
    .type('Symbol')
    .required(true)
    .validations([{ size: { min: 1 } }])

  agents.changeFieldControl('headshotAlt', 'builtin', 'singleLine', {
    helpText:
      'Describe the headshot for people who cannot see it, e.g. "Ada Lovelace smiling in the studio". ' +
      'Seeded from the asset description or the Agent’s name; rewrite it if it says only "headshot".',
  })

  migration.transformEntries({
    contentType: 'agents',
    from: ['firstName', 'lastName', 'headshot', 'headshotAlt'],
    to: ['headshotAlt'],
    shouldPublish: 'preserve',
    async transformEntryForLocale(fields, locale) {
      if (fields.headshotAlt?.[locale]?.trim()) return undefined // Already written by an editor.
      const name = [fields.firstName?.[locale], fields.lastName?.[locale]]
        .map((part) => part?.trim())
        .filter(Boolean)
        .join(' ')
      if (!name) return undefined // Nothing in this locale to seed from.
      const assetId = fields.headshot?.[locale]?.sys?.id
      const description = assetId ? await assetDescription(context, assetId, locale) : undefined
      return { headshotAlt: description || `${name}, headshot` }
    },
  })
}

/** The asset's description in the locale, or undefined if it has none or cannot be read. */
async function assetDescription(context, assetId, locale) {
  try {
    const asset = await context.makeRequest({ method: 'GET', url: `/assets/${assetId}` })
    return asset?.fields?.description?.[locale]?.trim() || undefined
  } catch {
    return undefined
  }
}
