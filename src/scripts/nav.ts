/**
 * The sticky nav: it hides while you scroll down and slides back in as soon as you
 * scroll up (Nav.astro styles the data-nav-state values). Keyboard focus on a nav
 * link always brings it back.
 */
import { navState } from './nav-state'

const header = document.querySelector<HTMLElement>('[data-site-header]')

if (header) {
  const menu = header.querySelector('details')
  let previousY = window.scrollY
  let ticking = false

  const update = () => {
    const y = window.scrollY
    const state = navState({ previousY, y, menuOpen: Boolean(menu?.open) })
    if (state) header.dataset.navState = state
    previousY = y
    ticking = false
  }

  window.addEventListener(
    'scroll',
    () => {
      if (!ticking) requestAnimationFrame(update)
      ticking = true
    },
    { passive: true }
  )
  header.addEventListener('focusin', () => {
    if (header.dataset.navState === 'hidden') header.dataset.navState = 'shown'
  })
  update()
}
