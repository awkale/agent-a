import type { ContentSource } from '../types'
import { fixtureAgents } from './agents'
import { fixtureCaseStudies } from './case-studies'
import { fixturePillars } from './pillars'

/** Content source backed by local fixtures. Used when CONTENT_SOURCE=fixtures. */
export const fixtureSource: ContentSource = {
  async getAgents() {
    return fixtureAgents
  },
  async getPillars() {
    return fixturePillars
  },
  async getCaseStudies() {
    return fixtureCaseStudies
  },
}
