import type { ContentSource } from '../types'
import { fixtureAgents } from './agents'
import { fixtureCaseStudies } from './case-studies'
import { fixtureClients } from './clients'
import { allFixturePhotos } from './photos'
import { fixturePillars } from './pillars'
import { fixtureTestimonials } from './testimonials'
import { fixtureWorkedWith } from './worked-with'

/** Content source backed by local fixtures. Used when CONTENT_SOURCE=fixtures. */
export const fixtureSource: ContentSource = {
  async getHeroSky() {
    return { videoUrl: '/video/sky.mp4', posterUrl: '/video/sky-poster.jpg', endUrl: '/video/sky-end.jpg' }
  },
  async getApproachFilm() {
    return undefined
  },
  async getAgents() {
    return fixtureAgents
  },
  async getPillars() {
    return fixturePillars
  },
  async getCaseStudies() {
    return fixtureCaseStudies
  },
  async getClients() {
    return Object.values(fixtureClients)
  },
  async getWorkedWith() {
    return fixtureWorkedWith
  },
  async getPhotos() {
    return allFixturePhotos
  },
  async getTestimonials() {
    return fixtureTestimonials
  },
}
