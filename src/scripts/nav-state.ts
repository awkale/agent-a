export type NavState = 'top' | 'hidden' | 'shown'

/** How far down the page (px) the nav stays put before it starts hiding and showing. */
const TOP = 120
/** Scroll movements smaller than this (px) don't change the nav. */
const TOLERANCE = 6

/**
 * The sticky nav's state for a scroll from previousY to y: in place at the top,
 * hidden while scrolling down, shown again when scrolling up. Undefined: no change.
 */
export function navState({
  previousY,
  y,
  menuOpen,
}: {
  previousY: number
  y: number
  menuOpen: boolean
}): NavState | undefined {
  if (y <= TOP) return 'top'
  if (menuOpen) return 'shown'
  if (Math.abs(y - previousY) < TOLERANCE) return undefined
  return y > previousY ? 'hidden' : 'shown'
}
