// AWK-98: the `photo` content type, and an optional header Photo on Pillars (the existing `process` type).
// Run with contentful-migration (see contentful/README.md). Not applied to the live space by the build.
module.exports = function createPhoto(migration) {
  const photo = migration
    .createContentType('photo')
    .name('Photo')
    .description(
      'A photograph shown in Agent A’s photo treatment (black-and-white or red duotone, applied by the site). ' +
        'Upload the original; do not pre-edit colour or crop.'
    )
    .displayField('alt')

  photo
    .createField('image')
    .name('Image')
    .type('Link')
    .linkType('Asset')
    .required(true)
    .validations([{ linkMimetypeGroup: ['image'] }])

  photo
    .createField('alt')
    .name('Alt text')
    .type('Symbol')
    .required(true)
    .validations([{ size: { min: 1 } }])

  photo
    .createField('kind')
    .name('Kind')
    .type('Symbol')
    .required(true)
    .validations([{ in: ['studio', 'atmosphere'] }])

  photo.createField('creditName').name('Credit name').type('Symbol')

  photo
    .createField('creditLink')
    .name('Credit link')
    .type('Symbol')
    .validations([{ regexp: { pattern: '^https?://\\S+$' } }])

  photo.changeFieldControl('image', 'builtin', 'assetLinkEditor', {
    helpText:
      'The original photo, untreated. The site makes it black-and-white or red duotone and crops it to 3:2, 1:1 or 4:5.',
  })

  photo.changeFieldControl('alt', 'builtin', 'singleLine', {
    helpText:
      'Describe what the photo shows for people who cannot see it, e.g. "Manhattan street at dusk, seen from above".',
  })

  photo.changeFieldControl('kind', 'builtin', 'dropdown', {
    helpText:
      'Studio: Agent A’s own photos of its people at work. Use studio photos only with the consent of the people shown. ' +
      'Atmosphere: stock (city, texture, objects, culture). Atmosphere photos never represent Agents, Clients or Agent A at work. ' +
      'No stock ever appears on Case Studies.',
  })

  photo.changeFieldControl('creditName', 'builtin', 'singleLine', {
    helpText:
      'Photographer’s name, e.g. for Unsplash photos. Leave empty for studio photos that need no credit.',
  })

  photo.changeFieldControl('creditLink', 'builtin', 'urlEditor', {
    helpText:
      'Link to the photographer or the photo, e.g. their Unsplash profile. Optional.',
  })

  const pillar = migration.editContentType('process')

  pillar
    .createField('headerPhoto')
    .name('Header photo')
    .type('Link')
    .linkType('Entry')
    .validations([{ linkContentType: ['photo'] }])

  pillar.changeFieldControl('headerPhoto', 'builtin', 'entryLinkEditor', {
    helpText:
      'Optional Photo shown above this Pillar on the Approach page, cropped to 3:2.',
  })
}
