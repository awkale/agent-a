# Astro over Next.js for the Gatsby replacement

The site is a mostly static marketing site whose content (Case Studies, Clients, Agents, Testimonials) lives in Contentful and is edited by non-technical people. We chose Astro, which builds static pages from Contentful at build time and ships near-zero JavaScript, with React islands only where something is interactive. We chose it over Next.js because we don't expect app-like features (logins, gated content, per-request rendering). If those become real requirements, revisit this decision rather than bolting them onto Astro.
