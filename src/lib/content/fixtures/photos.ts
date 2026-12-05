import type { Photo, PhotoKind, PhotoPlacement } from '../types'
import { placeholderImage } from './placeholder-image'

const WIDTHS = [640, 1280, 1920]

interface PlaceholderOptions {
  placement?: PhotoPlacement
  placementOrder?: number
  credit?: Photo['credit']
}

/** A placeholder Photo at several widths, 3:2, so fixture builds need no network. */
function placeholderPhoto(
  id: string,
  kind: PhotoKind,
  alt: string,
  { placement = 'none', placementOrder, credit }: PlaceholderOptions = {}
): Photo {
  return {
    id,
    ...placeholderImage(alt, 1920, 1280, WIDTHS),
    kind,
    placement,
    ...(placementOrder !== undefined && { placementOrder }),
    ...(credit && { credit }),
  }
}

/**
 * Fixture Photos. Real photos are sourced separately. Placed like the homepage
 * expects: six in the hero mosaic, two section breaks, one beside "Let's talk".
 */
export const fixturePhotos = {
  cityAtDusk: placeholderPhoto('photo-city-at-dusk', 'atmosphere', 'Manhattan street at dusk, seen from above', {
    placement: 'hero',
    placementOrder: 1,
    credit: { name: 'Placeholder Photographer', url: 'https://unsplash.com/' },
  }),
  studioWhiteboard: placeholderPhoto(
    'photo-studio-whiteboard',
    'studio',
    'Agent A team sketching ideas on a whiteboard',
    { placement: 'hero', placementOrder: 2 }
  ),
  paperTexture: placeholderPhoto('photo-paper-texture', 'atmosphere', 'Close-up of folded paper texture', {
    placement: 'hero',
    credit: { name: 'Credit Without Link' },
  }),
  bridgeAtNight: placeholderPhoto('photo-bridge-at-night', 'atmosphere', 'Manhattan Bridge lit up at night', {
    placement: 'sectionBreak',
    credit: { name: 'Placeholder Photographer', url: 'https://unsplash.com/' },
  }),
  studioWorkshop: placeholderPhoto('photo-studio-workshop', 'studio', 'Agents running a workshop around a long table', {
    placement: 'letsTalk',
  }),
  rooftop: placeholderPhoto('photo-rooftop', 'atmosphere', 'Friends on a rooftop with the skyline behind', {
    placement: 'hero',
    placementOrder: 4,
  }),
  studioDesk: placeholderPhoto('photo-studio-desk', 'studio', 'Two Agents reviewing work at a desk', {
    placement: 'hero',
    placementOrder: 5,
  }),
  dancers: placeholderPhoto('photo-dancers', 'atmosphere', 'A crowd dancing in front of a DJ', {
    placement: 'hero',
    placementOrder: 6,
  }),
  neonSign: placeholderPhoto('photo-neon-sign', 'atmosphere', 'Red neon sign reflected in a wet window', {
    placement: 'sectionBreak',
  }),
} satisfies Record<string, Photo>

/** Every fixture Photo, oldest first (the order Contentful returns them in). */
export const allFixturePhotos: Photo[] = Object.values(fixturePhotos)
