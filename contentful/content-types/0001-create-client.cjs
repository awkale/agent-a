// AWK-94: the `client` content type. Created alongside the old `work` type, which is untouched.
// Run with contentful-migration; see contentful/README.md.
module.exports = function createClient(migration) {
  const client = migration
    .createContentType('client')
    .name('Client')
    .description('A brand or company Agent A has worked for. Can have many Case Studies; appears on the logo wall.')
    .displayField('name')

  client
    .createField('name')
    .name('Name')
    .type('Symbol')
    .required(true)
    .validations([{ unique: true }])

  client
    .createField('logo')
    .name('Logo')
    .type('Link')
    .linkType('Asset')
    .validations([{ linkMimetypeGroup: ['image'] }])

  client.createField('showOnLogoWall').name('Show on logo wall').type('Boolean').defaultValue({ 'en-US': true })

  client.changeFieldControl('showOnLogoWall', 'builtin', 'boolean', {
    helpText: 'Show this Client’s logo on the logo wall. Needs a logo.',
    trueLabel: 'Yes',
    falseLabel: 'No',
  })
}
