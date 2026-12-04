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

/** Everything a content source must provide. Add a read here, then to each source. */
export interface ContentSource {
  /** All Agents, in the editor-defined order. */
  getAgents(): Promise<Agent[]>
  /** All Pillars, in the editor-defined order, numbered from 1. */
  getPillars(): Promise<Pillar[]>
}
