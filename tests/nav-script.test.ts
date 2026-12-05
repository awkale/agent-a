import { describe, expect, it } from 'vitest'

import { navState } from '../src/scripts/nav-state'

/** The sticky nav: hides while scrolling down, comes back as soon as you scroll up. */
describe('navState', () => {
  it('rests in place at the top of the page', () => {
    expect(navState({ previousY: 300, y: 40, menuOpen: false })).toBe('top')
  })

  it('hides while scrolling down the page', () => {
    expect(navState({ previousY: 400, y: 460, menuOpen: false })).toBe('hidden')
  })

  it('shows again when scrolling back up', () => {
    expect(navState({ previousY: 900, y: 880, menuOpen: false })).toBe('shown')
  })

  it('ignores tiny scroll movements', () => {
    expect(navState({ previousY: 900, y: 897, menuOpen: false })).toBeUndefined()
  })

  it('never hides while the mobile menu is open', () => {
    expect(navState({ previousY: 400, y: 460, menuOpen: true })).toBe('shown')
  })
})
