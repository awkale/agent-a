import { createRequire } from 'node:module'

import { describe, expect, it } from 'vitest'

const require = createRequire(import.meta.url)
const createPhoto = require('../../contentful/content-types/0003-create-photo.cjs')

type Calls = Record<string, unknown>

interface RecordedField extends Calls {
  id: string
}

interface RecordedType {
  id: string
  created: boolean
  props: Calls
  fields: Record<string, RecordedField>
  controls: Record<string, { widgetId: string; settings?: Calls }>
}

/**
 * A chainable stand-in: `special` methods run as given; any other setter call,
 * e.g. `.name('Photo')`, is recorded into `props`.
 */
function recorder(props: Calls, special: Record<string, (...args: never[]) => unknown> = {}): unknown {
  const self: unknown = new Proxy(
    {},
    {
      get: (_, key) =>
        special[key as string] ??
        ((value: unknown) => {
          // oxlint-disable-next-line no-param-reassign -- recording calls into props is this stand-in's job
          props[key as string] = value
          return self
        }),
    }
  )
  return self
}

/** Records what a contentful-migration script asks for, without a space. */
function recordMigration() {
  const types: Record<string, RecordedType> = {}
  const contentType = (id: string, created: boolean) => {
    const type: RecordedType = {
      id,
      created,
      props: {},
      fields: {},
      controls: {},
    }
    types[id] = type
    return recorder(type.props, {
      createField: (fieldId: string) => {
        const field = { id: fieldId }
        type.fields[fieldId] = field
        return recorder(field)
      },
      changeFieldControl: (fieldId: string, _ns: string, widgetId: string, settings?: Calls) => {
        type.controls[fieldId] = { widgetId, settings }
      },
    })
  }
  const migration = {
    createContentType: (id: string) => contentType(id, true),
    editContentType: (id: string) => contentType(id, false),
  }
  return { migration, types }
}

describe('0003-create-photo migration', () => {
  const { migration, types } = recordMigration()
  createPhoto(migration)
  const photo = types.photo!
  const help = (fieldId: string, type = photo) => String(type.controls[fieldId]?.settings?.helpText ?? '')

  it('creates the photo content type', () => {
    expect(photo.created).toBe(true)
    expect(photo.props.name).toBe('Photo')
  })

  it('has an image asset, required alt, optional credit and a studio/atmosphere kind', () => {
    expect(photo.fields.image).toMatchObject({
      type: 'Link',
      linkType: 'Asset',
      required: true,
    })
    expect(photo.fields.alt).toMatchObject({ type: 'Symbol', required: true })
    expect(photo.fields.creditName).toMatchObject({ type: 'Symbol' })
    expect(photo.fields.creditName!.required).not.toBe(true)
    expect(photo.fields.creditLink).toMatchObject({ type: 'Symbol' })
    expect(photo.fields.creditLink!.required).not.toBe(true)
    expect(photo.fields.kind).toMatchObject({ type: 'Symbol', required: true })
    expect(photo.fields.kind!.validations).toContainEqual({
      in: ['studio', 'atmosphere'],
    })
  })

  it('documents the usage rules for editors in help text', () => {
    expect(help('kind')).toMatch(/atmosphere.*never.*Agents.*Clients.*Agent A at work/i)
    expect(help('kind')).toMatch(/studio.*consent/i)
    expect(help('kind')).toMatch(/no stock.*Case Stud/i)
    expect(help('alt')).not.toBe('')
    expect(help('creditName')).toMatch(/unsplash/i)
  })

  it('gives Pillars (the process type) an optional header Photo', () => {
    const process = types.process!
    expect(process.created).toBe(false)
    expect(process.fields.headerPhoto).toMatchObject({
      type: 'Link',
      linkType: 'Entry',
    })
    expect(process.fields.headerPhoto!.required).not.toBe(true)
    expect(process.fields.headerPhoto!.validations).toContainEqual({
      linkContentType: ['photo'],
    })
    expect(help('headerPhoto', process)).not.toBe('')
  })
})
