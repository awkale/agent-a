// The `workedWith` content type: one name per entry in the plain text "Who we've worked with" list on the
// homepage and the Work page. Separate from `client`, which is tied to Case Studies and logos.
// Run with contentful-migration; see contentful/README.md. Already created in the live space.
module.exports = function createWorkedWith(migration) {
  const workedWith = migration
    .createContentType('workedWith')
    .name('Worked with')
    .description(
      'A name in the plain text "Who we\'ve worked with" list on the homepage and the Work page. Not tied to a Case Study or a logo.'
    )
    .displayField('name')

  workedWith.createField('name').name('Name').type('Symbol').required(true)
  workedWith.createField('order').name('Order').type('Integer')

  workedWith.changeFieldControl('order', 'builtin', 'numberEditor', {
    helpText: 'Position in the list, lowest first. Names without a number go last.',
  })
}
