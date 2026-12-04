import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    // Contentful migration unit tests (AWK-94). Pure: no build, no network.
    include: ['contentful/**/*.test.ts'],
  },
})
