/// <reference types="vitest/config" />
import { getViteConfig } from 'astro/config'

// getViteConfig lets tests import .astro components (rendered with the Astro container API).
export default getViteConfig({
  test: {
    // tests/: build-output tests. contentful/: Contentful migration unit tests (pure, no build).
    include: ['tests/**/*.test.ts', 'contentful/**/*.test.ts'],
    // Builds the site once into dist/ with fixture content before the build-output tests run.
    globalSetup: ['tests/build/global-setup.ts'],
  },
})
