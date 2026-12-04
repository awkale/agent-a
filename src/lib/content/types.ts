/**
 * Domain types for site content, in glossary language (see GLOSSARY.md).
 * Pages and components use only these, never Contentful response shapes.
 */

/** An image ready to render. `alt` is never empty. */
export interface Image {
  url: string
  alt: string
  width: number
  height: number
}

/** A member of the Agent A team. */
export interface Agent {
  id: string
  name: string
  title: string
  /** Plain text; paragraphs separated by blank lines. */
  bio: string
  headshot: Image
}

/** One numbered part of Agent A's approach. */
export interface Pillar {
  id: string
  /** 1-based position in the approach; shown as 01, 02, 03… */
  number: number
  name: string
  /** Plain text. */
  description: string
}

/** An image with a srcset of resized versions, for responsive rendering. */
export interface ResponsiveImage extends Image {
  /** `<url> <width>w` candidates, smallest first. */
  srcset: string
}

/** A real project image or video (never stock). */
export type Media =
  | { kind: 'image'; image: ResponsiveImage }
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
}

/** A Case Study and the one after it in sort order (the last wraps to the first). */
export interface CaseStudyWithNext {
  caseStudy: CaseStudy
  next: CaseStudy
}

/** Everything a content source must provide. Add a read here, then to each source. */
export interface ContentSource {
  /** All Agents, in the editor-defined order. */
  getAgents(): Promise<Agent[]>
  /** All Pillars, in the editor-defined order, numbered from 1. */
  getPillars(): Promise<Pillar[]>
  /** All Case Studies, in sort order. Empty until the content type exists. */
  getCaseStudies(): Promise<CaseStudy[]>
}
