import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    // tests/: build-output tests. contentful/: Contentful migration unit tests (pure, no build).
    include: ['tests/**/*.test.ts', 'contentful/**/*.test.ts'],
    // Builds the site once into dist/ with fixture content before the build-output tests run.
    globalSetup: ['tests/build/global-setup.ts'],
  },
})
