import type { Photo, PhotoKind } from '../types'
import { placeholderImage } from './placeholder-image'

const WIDTHS = [640, 1280, 1920]

/** A placeholder Photo at several widths, 3:2, so fixture builds need no network. */
function placeholderPhoto(id: string, kind: PhotoKind, alt: string, credit?: Photo['credit']): Photo {
  const sources = WIDTHS.map((width) => {
    const height = Math.round((width * 2) / 3)
    return { url: placeholderImage(alt, width, height).url, width }
  })
  const largest = WIDTHS[WIDTHS.length - 1]!
  return {
    id,
    alt,
    kind,
    sources,
    width: largest,
    height: Math.round((largest * 2) / 3),
    ...(credit && { credit }),
  }
}

/** Fixture Photos. Real photos are sourced separately. */
export const fixturePhotos = {
  cityAtDusk: placeholderPhoto('photo-city-at-dusk', 'atmosphere', 'Manhattan street at dusk, seen from above', {
    name: 'Placeholder Photographer',
    url: 'https://unsplash.com/',
  }),
  studioWhiteboard: placeholderPhoto(
    'photo-studio-whiteboard',
    'studio',
    'Agent A team sketching ideas on a whiteboard'
  ),
  paperTexture: placeholderPhoto('photo-paper-texture', 'atmosphere', 'Close-up of folded paper texture', {
    name: 'Credit Without Link',
  }),
  bridgeAtNight: placeholderPhoto('photo-bridge-at-night', 'atmosphere', 'Manhattan Bridge lit up at night', {
    name: 'Placeholder Photographer',
    url: 'https://unsplash.com/',
  }),
  studioWorkshop: placeholderPhoto('photo-studio-workshop', 'studio', 'Agents running a workshop around a long table'),
  neonSign: placeholderPhoto('photo-neon-sign', 'atmosphere', 'Red neon sign reflected in a wet window'),
} satisfies Record<string, Photo>

/** Every fixture Photo, oldest first (the order Contentful returns them in). */
export const allFixturePhotos: Photo[] = Object.values(fixturePhotos)
