import { describe, expect, it } from 'vitest'

import { motionAllowed } from '../src/scripts/motion-allowed'

/** The motion script runs only for visitors who have not asked for reduced motion. */
describe('motionAllowed', () => {
  const matchMedia = (reduce: boolean) => (query: string) => ({
    matches: query.includes('prefers-reduced-motion: reduce') ? reduce : false,
  })

  it('allows motion by default', () => {
    expect(motionAllowed(matchMedia(false))).toBe(true)
  })

  it('turns all motion off when reduced motion is requested', () => {
    expect(motionAllowed(matchMedia(true))).toBe(false)
  })
})
