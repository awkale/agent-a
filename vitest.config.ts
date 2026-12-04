import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    // Builds the site once into dist/ with fixture content before the build-output tests run.
    globalSetup: ['tests/build/global-setup.ts'],
  },
})
