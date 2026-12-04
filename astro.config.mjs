// @ts-check
import { defineConfig } from 'astro/config'
import sitemap from '@astrojs/sitemap'
import tailwindcss from '@tailwindcss/vite'
import { SITE_URL } from './src/site.ts'

export default defineConfig({
  site: SITE_URL,
  output: 'static',
  integrations: [
    sitemap({
      filter: (page) =>
        !page.includes('/404') && !page.includes('/contact/thanks'),
    }),
  ],
  vite: {
    // Pin the project tsconfig. Without it, a build run from a checkout nested
    // inside another checkout (e.g. a git worktree) can pick up the outer
    // tsconfig.json and fail to resolve astro/tsconfigs/strict.
    tsconfig: './tsconfig.json',
    plugins: [tailwindcss()],
  },
})
