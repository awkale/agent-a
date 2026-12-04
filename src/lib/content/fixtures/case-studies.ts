import type { CaseStudy, Media } from '../types'
import { fixtureClients } from './clients'
import { placeholderImage } from './placeholder-image'

function imageMedia(alt: string, width: number, height: number): Media {
  const image = placeholderImage(alt, width, height)
  return {
    kind: 'image',
    image: { ...image, srcset: `${image.url} ${width}w` },
  }
}

const launchFilm: Media = {
  kind: 'video',
  url: 'https://videos.ctfassets.net/fixture/northwind-launch-film.mp4',
  mimeType: 'video/mp4',
  title: 'Northwind Reserve launch film',
}

/**
 * Fixture Case Studies, already in sort order. Between them they cover: a full
 * rich-text body, no body, a video in the gallery, and a video as hero media.
 */
export const fixtureCaseStudies: CaseStudy[] = [
  {
    id: 'case-study-northwind-reserve',
    slug: 'northwind-reserve',
    title: 'Launching Northwind Reserve',
    client: fixtureClients.northwind,
    summary:
      'A new premium rum, from consumer insight to shelf in nine months.',
    body: [
      {
        kind: 'heading',
        level: 2,
        content: [{ kind: 'text', text: 'The challenge' }],
      },
      {
        kind: 'paragraph',
        content: [
          {
            kind: 'text',
            text: 'Premium rum drinkers did not believe a big brand could be craft.',
          },
        ],
      },
      {
        kind: 'heading',
        level: 2,
        content: [{ kind: 'text', text: 'Our approach' }],
      },
      {
        kind: 'list',
        ordered: true,
        items: [
          [
            {
              kind: 'paragraph',
              content: [
                { kind: 'text', text: 'Global research in four markets' },
              ],
            },
          ],
          [
            {
              kind: 'paragraph',
              content: [
                { kind: 'text', text: 'A brand story built on the distillery' },
              ],
            },
          ],
        ],
      },
      {
        kind: 'media',
        media: imageMedia('Northwind Reserve bottle on the bar', 1600, 900),
      },
      {
        kind: 'heading',
        level: 2,
        content: [{ kind: 'text', text: 'The outcome' }],
      },
      {
        kind: 'paragraph',
        content: [
          { kind: 'text', text: 'Sold out in its first month. ', bold: true },
          {
            kind: 'link',
            href: 'https://example.com/northwind-press',
            content: [{ kind: 'text', text: 'Read the press coverage' }],
          },
        ],
      },
    ],
    heroMedia: imageMedia('Northwind Reserve hero shot', 1600, 900),
    gallery: [
      imageMedia('Northwind Reserve label detail', 1200, 1200),
      launchFilm,
      imageMedia('Northwind Reserve launch event', 1600, 1067),
    ],
    capabilities: ['Brand Strategy', 'Innovation', 'Packaging'],
    featured: true,
  },
  {
    id: 'case-study-acme-glow',
    slug: 'acme-glow',
    title: 'Acme Glow skincare line',
    client: fixtureClients.acme,
    summary: 'A skincare line for people who hate skincare routines.',
    body: [],
    heroMedia: imageMedia('Acme Glow product family', 1600, 900),
    gallery: [
      imageMedia('Acme Glow packaging sketches', 1200, 900),
      imageMedia('Acme Glow shelf in store', 1200, 900),
    ],
    capabilities: ['Innovation', 'Design'],
    featured: false,
  },
  {
    id: 'case-study-northwind-spritz',
    slug: 'northwind-spritz',
    title: 'Northwind Spritz',
    client: fixtureClients.northwind,
    summary: 'A ready-to-drink spritz for summer, told in one film.',
    body: [],
    heroMedia: launchFilm,
    gallery: [imageMedia('Northwind Spritz cans on ice', 1200, 900)],
    capabilities: ['Creative'],
    featured: false,
  },
]
