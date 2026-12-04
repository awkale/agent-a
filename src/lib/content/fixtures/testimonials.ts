import type { Testimonial } from '../types'
import { fixtureCaseStudies } from './case-studies'
import { fixtureClients } from './clients'

const northwindReserve = fixtureCaseStudies.find((caseStudy) => caseStudy.slug === 'northwind-reserve')!

/**
 * Fixture Testimonials: exactly three, the fewest the homepage shows. Fictional
 * people at fictional Clients. One links to a Case Study; the others don't.
 */
export const fixtureTestimonials: Testimonial[] = [
  {
    id: 'testimonial-northwind',
    quote: 'They found the truth about our drinkers that we had been walking past for years.',
    personName: 'Ana Ruiz',
    personRole: 'Chief Marketing Officer',
    client: fixtureClients.northwind,
    caseStudy: { slug: northwindReserve.slug, title: northwindReserve.title },
  },
  {
    id: 'testimonial-globex',
    quote: 'Fearless ideas, backed by facts. Our board said yes in one meeting.',
    personName: 'Sam Okafor',
    personRole: 'VP Brand',
    client: fixtureClients.globex,
  },
  {
    id: 'testimonial-acme',
    quote: 'Agent A asked the questions nobody else in the room would ask.',
    personName: 'Mei Lin',
    personRole: 'Head of Innovation',
    client: fixtureClients.acme,
  },
]
