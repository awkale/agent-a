import type { Pillar } from '../types'
import { fixturePhotos } from './photos'

/** Fixture Pillars, already in display order. The last one has no header Photo. */
export const fixturePillars: Pillar[] = [
  {
    id: 'pillar-research',
    number: 1,
    name: 'Global research',
    description:
      'We start with the truth: what people actually think, feel and do, everywhere your brand lives.',
    headerPhoto: fixturePhotos.cityAtDusk,
  },
  {
    id: 'pillar-strategy',
    number: 2,
    name: 'Brand strategy',
    description:
      'We turn insight into a clear point of view on where your brand should go next.',
    headerPhoto: fixturePhotos.studioWhiteboard,
  },
  {
    id: 'pillar-creative',
    number: 3,
    name: 'Creative',
    description: 'We make ideas people remember, in every medium that matters.',
    headerPhoto: fixturePhotos.paperTexture,
  },
  {
    id: 'pillar-innovation',
    number: 4,
    name: 'Innovation',
    description:
      'We prototype what comes next, from new products to new businesses.',
  },
]
