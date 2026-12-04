/** Site-wide constants used by the layout, SEO tags and astro.config.mjs. */

export const SITE_URL = 'https://www.agent-a-ny.com'

export const SITE_NAME = 'Agent A'

export const DEFAULT_DESCRIPTION =
  'Agent A is a brand innovation studio. We merge curiosity, insight and imagination to help brands matter.'

/** Served from public/. */
export const DEFAULT_OG_IMAGE = '/images/og-default.png'

export const TWITTER_HANDLE = '@agent_a_ny'

export const GA4_MEASUREMENT_ID = 'G-6XMGKXDJC9'

export const NAV_LINKS = [
  { href: '/work', label: 'Work' },
  { href: '/team', label: 'Team' },
  { href: '/approach', label: 'Approach' },
  { href: '/contact', label: 'Contact' },
] as const
