/**
 * Domain types for site content, in glossary language (see GLOSSARY.md).
 * Pages and components use only these, never Contentful response shapes.
 */

/** One rendition of an image at a given pixel width. */
export interface ImageSource {
  url: string
  width: number
}

/**
 * An image ready to render responsively. Every image on the site (headshots,
 * logos, Case Study media, Photos) has this shape.
 */
export interface Image {
  /** The default rendition, for `src`. */
  url: string
  /** Never empty. */
  alt: string
  /** Pixel size of the default rendition; gives the aspect ratio. */
  width: number
  height: number
  /** Every rendition, smallest first, for `srcset`. At least one. */
  sources: ImageSource[]
}

/** A member of the Agent A team. */
export interface Agent {
  id: string
  name: string
  title: string
  /** Plain-text paragraphs; empty when the Agent has no bio. */
  bio: string[]
}

/**
 * What a Photo shows, which limits where it may be used:
 * - studio: Agent A's own photos of its people at work (used only with consent)
 * - atmosphere: stock (city, texture, objects, culture); never stands for
 *   Agents, Clients or Agent A at work, and never appears on Case Studies
 */
export type PhotoKind = 'studio' | 'atmosphere'

/**
 * Where an editor placed a Photo on the homepage:
 * - hero: the layered grid at the top
 * - sectionBreak: a full-width break between sections
 * - letsTalk: beside the "Let's talk" call to action
 * - team: the full-width band on the Team page (not on the homepage)
 * - none: not placed (Pillar header Photos are linked from the Pillar)
 */
export type PhotoPlacement = 'hero' | 'sectionBreak' | 'letsTalk' | 'team' | 'none'

/**
 * A photograph in Agent A's photo treatment (see components/Photo.astro).
 * The source file is untreated; black-and-white or duotone is applied in CSS.
 * Its default rendition (`url`, `width`, `height`) is the largest.
 */
export interface Photo extends Image {
  id: string
  kind: PhotoKind
  placement: PhotoPlacement
  /** Order within the placement, lowest first; unordered Photos go after, oldest first. */
  placementOrder?: number
  /** Photographer credit, e.g. for Unsplash. */
  credit?: { name: string; url?: string }
}

/** One numbered part of Agent A's approach. */
export interface Pillar {
  id: string
  /** 1-based position in the approach; shown as 01, 02, 03… (see pillarLabel) */
  number: number
  name: string
  /** Plain text. */
  description: string
  headerPhoto?: Photo
}

/** A real project image or video (never stock). */
export type Media =
  | { kind: 'image'; image: Image }
  | {
      kind: 'video'
      url: string
      /** e.g. video/mp4 */
      mimeType: string
      /** Accessible name for the video; never empty. */
      title: string
    }

/** A brand or company Agent A has worked for. */
export interface Client {
  id: string
  name: string
  /** The Client's logo; its alt text is the Client name. */
  logo?: Image
  /** Whether the editor wants this Client on the homepage logo wall. */
  showOnLogoWall?: boolean
}

/** A Client shown on the logo wall: one that has a logo. */
export interface LogoWallClient extends Client {
  logo: Image
}

/** The Photos placed on the homepage, each used at most once. */
export interface HomepagePhotos {
  /** The photo mosaic under the hero. */
  hero: Photo[]
  /** Full-width breaks between sections, in page order. */
  breaks: Photo[]
  /** The Photo beside the "Let's talk" call to action. */
  letsTalk?: Photo
}

/** Inline rich text: plain text with marks, or a link around inline text. */
export type RichTextInline =
  | {
      kind: 'text'
      text: string
      bold?: boolean
      italic?: boolean
      underline?: boolean
    }
  | { kind: 'link'; href: string; content: RichTextInline[] }

/** A block of rich text. A Case Study body is a list of these. */
export type RichTextBlock =
  | { kind: 'paragraph'; content: RichTextInline[] }
  | { kind: 'heading'; level: 2 | 3; content: RichTextInline[] }
  | { kind: 'list'; ordered: boolean; items: RichTextBlock[][] }
  | { kind: 'quote'; blocks: RichTextBlock[] }
  | { kind: 'rule' }
  | { kind: 'media'; media: Media }

/** One project Agent A did for one Client, told as a story with media. */
export interface CaseStudy {
  id: string
  /** URL segment: the Case Study lives at /work/<slug>. */
  slug: string
  title: string
  client: Client
  /** Plain text. */
  summary: string
  /** Challenge → approach → outcome. Empty when the Case Study has no body. */
  body: RichTextBlock[]
  heroMedia?: Media
  gallery: Media[]
  capabilities: string[]
  featured: boolean
  /** One-line headline result, shown on the lead Work card (e.g. "Sales up 45% in a category growing 6%."). Optional. */
  result?: string
}

/** A Case Study and the one after it in sort order (the last wraps to the first). */
export interface CaseStudyWithNext {
  caseStudy: CaseStudy
  next: CaseStudy
  /** The image for link previews (Open Graph): the hero image, if the hero media is one. */
  shareImage?: Image
}

/** A quote about working with Agent A, attributed to a named person at a Client. */
export interface Testimonial {
  id: string
  /** Plain text, without quotation marks. */
  quote: string
  personName: string
  /** The person's job title at the Client, e.g. "VP Marketing". */
  personRole: string
  client: Client
  /** The Case Study the quote is about; the quote links to its page. */
  caseStudy?: Pick<CaseStudy, 'slug' | 'title'>
}

/** Everything a content source must provide. Add a read here, then to each source. */
/** The homepage hero's video and its two frames (Contentful assets, so editors can swap the clip). */
export interface HeroSky {
  /** The silent video, played once. */
  videoUrl: string
  /** First frame, shown until the video can play. */
  posterUrl: string
  /** Last frame, shown instead of the video for visitors who prefer reduced motion. */
  endUrl: string
}

/** The Approach page's film (Contentful assets): the silent video, its first frame and its last frame. */
export type ApproachFilm = HeroSky

export interface ContentSource {
  /** The Approach page film, or undefined if its assets are not there (the page then shows its text on a plain band). */
  getApproachFilm(): Promise<ApproachFilm | undefined>
  /** The homepage hero video, or undefined if its assets are not there. */
  getHeroSky(): Promise<HeroSky | undefined>
  /** All Agents, in the editor-defined order. */
  getAgents(): Promise<Agent[]>
  /** All Pillars, in the editor-defined order, numbered from 1. */
  getPillars(): Promise<Pillar[]>
  /** All Case Studies, in sort order. Empty until the content type exists. */
  getCaseStudies(): Promise<CaseStudy[]>
  /** All Clients, on the logo wall or not. Empty until the content type exists. */
  getClients(): Promise<Client[]>
  /** The names in the plain text "Who we've worked with" list, in the editor-defined order. Empty until the content type exists. */
  getWorkedWith(): Promise<string[]>
  /** All Photos, oldest upload first. Empty until the content type exists. */
  getPhotos(): Promise<Photo[]>
  /** All published Testimonials, oldest first. Empty until the content type exists. */
  getTestimonials(): Promise<Testimonial[]>
}
