import { describe, expect, it } from 'vitest'

import { SKY_OFF_WHITE, SKY_RED, skyLogoColor } from '../src/scripts/sky-hero'

/** The hero logo shifts from off-white to red between 3.5 s and 9.5 s of the sky video. */
describe('skyLogoColor', () => {
  it('is off-white until 3.5 s', () => {
    expect(skyLogoColor(0)).toBe(SKY_OFF_WHITE)
    expect(skyLogoColor(3.5)).toBe(SKY_OFF_WHITE)
  })

  it('is red from 9.5 s and stays red at the end', () => {
    expect(skyLogoColor(9.5)).toBe(SKY_RED)
    expect(skyLogoColor(10)).toBe(SKY_RED)
    expect(skyLogoColor(60)).toBe(SKY_RED)
  })

  it('blends between the two colours in the middle', () => {
    // Halfway: (3.5 + 9.5) / 2 = 6.5 s.
    expect(skyLogoColor(6.5)).toBe('rgb(236, 138, 138)')
  })

  it('treats a bad time as the start', () => {
    expect(skyLogoColor(Number.NaN)).toBe(SKY_OFF_WHITE)
    expect(skyLogoColor(-3)).toBe(SKY_OFF_WHITE)
  })
})
