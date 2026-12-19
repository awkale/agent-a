import { describe, expect, it } from 'vitest'

import { SKY_OFF_WHITE, SKY_RED, skyLogoColor } from '../src/scripts/sky-hero'

/** The hero logo shifts from off-white to red between 5 s and 13.5 s of the sky video. */
describe('skyLogoColor', () => {
  it('is off-white until 5 s', () => {
    expect(skyLogoColor(0)).toBe(SKY_OFF_WHITE)
    expect(skyLogoColor(5)).toBe(SKY_OFF_WHITE)
  })

  it('is red from 13.5 s and stays red at the end', () => {
    expect(skyLogoColor(13.5)).toBe(SKY_RED)
    expect(skyLogoColor(14)).toBe(SKY_RED)
    expect(skyLogoColor(60)).toBe(SKY_RED)
  })

  it('blends between the two colours in the middle', () => {
    // Halfway: (5 + 13.5) / 2 = 9.25 s.
    expect(skyLogoColor(9.25)).toBe('rgb(236, 138, 138)')
  })

  it('treats a bad time as the start', () => {
    expect(skyLogoColor(Number.NaN)).toBe(SKY_OFF_WHITE)
    expect(skyLogoColor(-3)).toBe(SKY_OFF_WHITE)
  })
})
