/** A stand-in for contentful-migration's `migration` object, for unit-testing content-type scripts. */

export type Calls = Record<string, unknown>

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

/** A `transformEntries` call, kept so tests can run its transform on sample entries. */
export interface RecordedTransform {
  contentType: string
  from: string[]
  to: string[]
  shouldPublish?: boolean | 'preserve'
  transformEntryForLocale: (
    fromFields: Record<string, Record<string, unknown> | undefined>,
    locale: string,
    entry: { id: string }
  ) => unknown
}

/** Records what a contentful-migration script asks for, without a space. */
export function recordMigration() {
  const types: Record<string, RecordedType> = {}
  const transforms: RecordedTransform[] = []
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
      editField: (fieldId: string) => {
        const field = type.fields[fieldId] ?? { id: fieldId }
        type.fields[fieldId] = field
        return recorder(field)
      },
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
    transformEntries: (config: RecordedTransform) => {
      transforms.push(config)
    },
  }
  return { migration, types, transforms }
}
