// AWK-101: the `testimonial` content type. Needs `client` (0001) and `caseStudy` (0002) to exist first.
// Run with contentful-migration (see contentful/README.md). Not applied to the live space by the build.
module.exports = function createTestimonial(migration) {
  const testimonial = migration
    .createContentType('testimonial')
    .name('Testimonial')
    .description(
      'A quote about working with Agent A, from a named person at a Client. ' +
        'The homepage shows Testimonials only once at least three are published.'
    )
    .displayField('personName')

  testimonial.createField('quote').name('Quote').type('Text').required(true)

  testimonial.createField('personName').name('Person’s name').type('Symbol').required(true)

  testimonial.createField('personRole').name('Person’s role').type('Symbol').required(true)

  testimonial
    .createField('client')
    .name('Client')
    .type('Link')
    .linkType('Entry')
    .required(true)
    .validations([{ linkContentType: ['client'] }])

  testimonial
    .createField('caseStudy')
    .name('Case Study')
    .type('Link')
    .linkType('Entry')
    .validations([{ linkContentType: ['caseStudy'] }])

  testimonial.changeFieldControl('quote', 'builtin', 'multipleLine', {
    helpText: 'The quote as the person said it, without quotation marks.',
  })
  testimonial.changeFieldControl('personRole', 'builtin', 'singleLine', {
    helpText: 'e.g. VP Marketing',
  })
  testimonial.changeFieldControl('caseStudy', 'builtin', 'entryLinkEditor', {
    helpText: 'Optional. The quote links to this Case Study.',
  })
}
