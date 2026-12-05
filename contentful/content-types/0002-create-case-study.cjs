// AWK-94: the `caseStudy` content type. Needs `client` (0001) to exist first.
// Created alongside the old `work` type, which is untouched. See contentful/README.md.
module.exports = function createCaseStudy(migration) {
  const caseStudy = migration
    .createContentType('caseStudy')
    .name('Case Study')
    .description('One project Agent A did for one Client, told as a story with media.')
    .displayField('title')

  caseStudy.createField('title').name('Title').type('Symbol').required(true)

  caseStudy
    .createField('slug')
    .name('Slug')
    .type('Symbol')
    .required(true)
    .validations([
      { unique: true },
      {
        regexp: { pattern: '^[a-z0-9]+(?:-[a-z0-9]+)*$' },
        message: 'Lowercase letters, numbers and single hyphens only, e.g. captain-morgan-innovation.',
      },
    ])

  caseStudy
    .createField('client')
    .name('Client')
    .type('Link')
    .linkType('Entry')
    .required(true)
    .validations([{ linkContentType: ['client'] }])

  caseStudy.createField('summary').name('Summary').type('Text').required(true)

  caseStudy
    .createField('body')
    .name('Body')
    .type('RichText')
    .validations([
      {
        enabledNodeTypes: [
          'heading-2',
          'heading-3',
          'ordered-list',
          'unordered-list',
          'blockquote',
          'hr',
          'embedded-asset-block',
          'hyperlink',
        ],
        message: 'Use headings, lists, quotes, links and embedded media.',
      },
    ])

  caseStudy
    .createField('heroMedia')
    .name('Hero media')
    .type('Link')
    .linkType('Asset')
    .validations([{ linkMimetypeGroup: ['image', 'video'] }])

  caseStudy
    .createField('gallery')
    .name('Gallery')
    .type('Array')
    .items({ type: 'Link', linkType: 'Asset', validations: [{ linkMimetypeGroup: ['image', 'video'] }] })

  caseStudy.createField('capabilities').name('Capabilities').type('Array').items({ type: 'Symbol' })

  caseStudy.createField('featured').name('Featured').type('Boolean').defaultValue({ 'en-US': false })

  caseStudy.createField('sortOrder').name('Sort order').type('Number')

  caseStudy.changeFieldControl('slug', 'builtin', 'slugEditor', { trackingFieldId: 'title' })
  caseStudy.changeFieldControl('capabilities', 'builtin', 'tagEditor', {
    helpText: 'e.g. Brand Strategy, Innovation, Packaging',
  })
  caseStudy.changeFieldControl('featured', 'builtin', 'boolean', {
    helpText: 'Featured Case Studies appear on the homepage.',
  })
  caseStudy.changeFieldControl('sortOrder', 'builtin', 'numberEditor', {
    helpText: 'Lower numbers come first.',
  })
}
