import type { Client } from '../types'
import { placeholderImage } from './placeholder-image'

const logo = (name: string) => placeholderImage(name, 400, 200, [200, 400])

/**
 * Fixture Clients. Fictional brands, so fixture builds never pass for real work.
 * Between them they cover the logo-wall rule: on the wall with a logo, off the
 * wall, on the wall without a logo, and a logo-wall-only Client with no Case Study.
 */
export const fixtureClients = {
  northwind: {
    id: 'client-northwind',
    name: 'Northwind Spirits',
    logo: logo('Northwind Spirits'),
    showOnLogoWall: true,
  },
  acme: {
    id: 'client-acme',
    name: 'Acme Beauty',
    logo: logo('Acme Beauty'),
    showOnLogoWall: false,
  },
  initech: { id: 'client-initech', name: 'Initech', logo: undefined, showOnLogoWall: true },
  globex: {
    id: 'client-globex',
    name: 'Globex Coffee',
    logo: logo('Globex Coffee'),
    showOnLogoWall: true,
  },
} satisfies Record<string, Client>
