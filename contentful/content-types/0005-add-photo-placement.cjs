// Review fix on AWK-92: editors choose where each Photo goes on the homepage, instead of the site
// picking by upload order. Adds `placement` and `placementOrder` to the existing `photo` type (0003).
// Run with contentful-migration (see contentful/README.md). Not applied to the live space by the build.
module.exports = function addPhotoPlacement(migration) {
  const photo = migration.editContentType('photo')

  photo
    .createField('placement')
    .name('Homepage placement')
    .type('Symbol')
    .defaultValue({ 'en-US': 'none' })
    .validations([{ in: ['hero', 'sectionBreak', 'letsTalk', 'none'] }])

  photo.createField('placementOrder').name('Placement order').type('Integer')

  photo.changeFieldControl('placement', 'builtin', 'dropdown', {
    helpText:
      'Where this Photo shows on the homepage. hero: the layered grid at the top (up to 3). ' +
      'sectionBreak: a full-width break between sections (up to 2). letsTalk: beside the "Let’s talk" call to action (1). ' +
      'none: not on the homepage. Pillar header Photos are not placed here: link them from the Pillar itself.',
  })

  photo.changeFieldControl('placementOrder', 'builtin', 'numberEditor', {
    helpText:
      'Order within the placement, lowest first. Photos without a number go after numbered ones, oldest upload first.',
  })
}
