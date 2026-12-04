import type { ContentSource } from '../types'
import { fixtureAgents } from './agents'

/** Content source backed by local fixtures. Used when CONTENT_SOURCE=fixtures. */
export const fixtureSource: ContentSource = {
  async getAgents() {
    return fixtureAgents
  },
}
