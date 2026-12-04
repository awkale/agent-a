import type { Client } from '../types'

/** Fixture Clients. Fictional brands, so fixture builds never pass for real work. */
export const fixtureClients = {
  northwind: { id: 'client-northwind', name: 'Northwind Spirits' },
  acme: { id: 'client-acme', name: 'Acme Beauty' },
} satisfies Record<string, Client>
