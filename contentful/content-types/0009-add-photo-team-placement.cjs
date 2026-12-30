// AWK-148: the Team page's photo band. Adds `team` to the photo type's placement list, so an editor can
// choose the Photo shown between the Agents and "How we work" on the Team page. Additive: existing
// Photos keep their placement. Run with contentful-migration (see contentful/README.md).
// Already applied to the live space.
module.exports = function addPhotoTeamPlacement(migration) {
  const photo = migration.editContentType('photo')

  photo
    .editField('placement')
    .name('Placement')
    .validations([{ in: ['hero', 'sectionBreak', 'letsTalk', 'team', 'none'] }])

  photo.changeFieldControl('placement', 'builtin', 'dropdown', {
    helpText:
      'Where this Photo shows. hero: the layered grid at the top of the homepage (up to 3). ' +
      'sectionBreak: a full-width break between homepage sections (up to 2). letsTalk: beside the "Let’s talk" call to action (1). ' +
      'team: the full-width band on the Team page (the first one is used). ' +
      'none: not placed. Pillar header Photos are not placed here: link them from the Pillar itself.',
  })
}
