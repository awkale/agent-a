import { createRequire } from 'node:module'

import { describe, expect, it } from 'vitest'

import { recordMigration } from './record-migration'

const require = createRequire(import.meta.url)
const addPhotoPlacement = require('../../contentful/content-types/0005-add-photo-placement.cjs')

describe('0005-add-photo-placement migration', () => {
  const { migration, types } = recordMigration()
  addPhotoPlacement(migration)
  const photo = types.photo!
  const help = (fieldId: string) => String(photo.controls[fieldId]?.settings?.helpText ?? '')

  it('edits the existing photo type and no other', () => {
    expect(photo.created).toBe(false)
    expect(Object.keys(types)).toEqual(['photo'])
  })

  it('adds a placement dropdown: hero, section break, Let’s talk or none (the default)', () => {
    expect(photo.fields.placement).toMatchObject({ type: 'Symbol', defaultValue: { 'en-US': 'none' } })
    expect(photo.fields.placement!.validations).toContainEqual({ in: ['hero', 'sectionBreak', 'letsTalk', 'none'] })
    expect(photo.controls.placement?.widgetId).toBe('dropdown')
  })

  it('adds an optional placement order number', () => {
    expect(photo.fields.placementOrder).toMatchObject({ type: 'Integer' })
    expect(photo.fields.placementOrder!.required).not.toBe(true)
  })

  it('explains placement to editors, including that Pillar header Photos are linked from the Pillar', () => {
    expect(help('placement')).toMatch(/hero/i)
    expect(help('placement')).toMatch(/Pillar/)
    expect(help('placementOrder')).toMatch(/upload/i)
  })
})
