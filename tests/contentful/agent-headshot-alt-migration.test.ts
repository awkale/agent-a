import { createRequire } from 'node:module'

import { describe, expect, it, vi } from 'vitest'

import { recordMigration } from './record-migration'

const require = createRequire(import.meta.url)
const addHeadshotAlt = require('../../contentful/content-types/0006-add-agent-headshot-alt.cjs')

/** A fake Management API that knows one asset with a description and one without. */
const makeRequest = vi.fn(async ({ url }: { url: string }) => {
  const descriptions: Record<string, string | undefined> = {
    '/assets/described': 'Ada laughing in the studio',
    '/assets/plain': undefined,
  }
  return { sys: { id: url }, fields: { description: { 'en-US': descriptions[url] } } }
})

describe('0006-add-agent-headshot-alt migration', () => {
  const { migration, types, transforms } = recordMigration()
  addHeadshotAlt(migration, { makeRequest })
  const agents = types.agents!
  const [seed] = transforms

  const fields = (firstName: string, lastName: string, headshotId?: string, headshotAlt?: string) => ({
    firstName: { 'en-US': firstName },
    lastName: { 'en-US': lastName },
    ...(headshotId && { headshot: { 'en-US': { sys: { type: 'Link', linkType: 'Asset', id: headshotId } } } }),
    ...(headshotAlt && { headshotAlt: { 'en-US': headshotAlt } }),
  })

  it('adds a required headshot alt text field to the existing agents type, and changes no other type', () => {
    expect(agents.created).toBe(false)
    expect(Object.keys(types)).toEqual(['agents'])
    expect(agents.fields.headshotAlt).toMatchObject({ type: 'Symbol', required: true })
    expect(String(agents.controls.headshotAlt?.settings?.helpText)).toMatch(/describe/i)
  })

  it('seeds every existing Agent, keeping published ones published', () => {
    expect(seed).toMatchObject({ contentType: 'agents', to: ['headshotAlt'], shouldPublish: 'preserve' })
  })

  it('seeds from the headshot asset’s description when it has one', async () => {
    await expect(
      seed!.transformEntryForLocale(fields('Ada', 'Lovelace', 'described'), 'en-US', { id: 'a' })
    ).resolves.toEqual({
      headshotAlt: 'Ada laughing in the studio',
    })
  })

  it('otherwise seeds "<firstName> <lastName>, headshot"', async () => {
    await expect(
      seed!.transformEntryForLocale(fields('Ben', 'Bloggs', 'plain'), 'en-US', { id: 'b' })
    ).resolves.toEqual({
      headshotAlt: 'Ben Bloggs, headshot',
    })
    await expect(seed!.transformEntryForLocale(fields('Cy', 'Young'), 'en-US', { id: 'c' })).resolves.toEqual({
      headshotAlt: 'Cy Young, headshot',
    })
  })

  it('leaves an Agent that already has alt text, or a locale with no name, untouched', async () => {
    await expect(
      seed!.transformEntryForLocale(fields('Ada', 'Lovelace', 'described', 'Already written'), 'en-US', { id: 'a' })
    ).resolves.toBeUndefined()
    await expect(
      seed!.transformEntryForLocale(fields('Ada', 'Lovelace'), 'fr-FR', { id: 'a' })
    ).resolves.toBeUndefined()
  })
})
