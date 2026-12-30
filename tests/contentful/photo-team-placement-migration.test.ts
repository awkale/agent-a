import { createRequire } from 'node:module'

import { describe, expect, it } from 'vitest'

import { recordMigration } from './record-migration'

const require = createRequire(import.meta.url)
const addPhotoTeamPlacement = require('../../contentful/content-types/0009-add-photo-team-placement.cjs')

describe('0009-add-photo-team-placement migration', () => {
  const { migration, types } = recordMigration()
  addPhotoTeamPlacement(migration)
  const photo = types.photo!

  it('edits the existing photo type and no other', () => {
    expect(photo.created).toBe(false)
    expect(Object.keys(types)).toEqual(['photo'])
  })

  it('adds team to the placement list and keeps the old values', () => {
    expect(photo.fields.placement!.validations).toContainEqual({
      in: ['hero', 'sectionBreak', 'letsTalk', 'team', 'none'],
    })
  })
})
