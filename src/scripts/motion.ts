/**
 * Scroll motion for every page, with GSAP and ScrollTrigger, plus Lenis smooth
 * scrolling on devices with a fine pointer. Does nothing when the visitor has asked
 * for reduced motion, and content is fully visible if this never runs: it only
 * hides things it is about to animate.
 *
 * Hooks, set in the markup:
 * - [data-reveal]: rises and fades in as it scrolls into view.
 * - [data-parallax="8"]: its image or video drifts by ±8% of the frame as the page scrolls.
 *   The Photo component sets it (parallax prop) and scales the image up to make room.
 * - [data-drift="-12"]: the element itself moves by that % of its height across the
 *   viewport, so neighbours move at different speeds (the homepage mosaic). Wide screens only.
 * - [data-scrub-text]: its words brighten one by one as it scrolls through the screen.
 * - [data-photo]: marked data-in-view while in the middle of the screen; on touch
 *   screens that turns the photo to colour (see Photo.astro).
 */
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'

import { motionAllowed } from './motion-allowed'

const all = <T extends Element = HTMLElement>(selector: string) => [...document.querySelectorAll<T>(selector)]

function smoothScroll() {
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return
  const lenis = new Lenis({ lerp: 0.1 })
  lenis.on('scroll', ScrollTrigger.update)
  gsap.ticker.add((time) => lenis.raf(time * 1000))
  gsap.ticker.lagSmoothing(0)
  // In-page links (e.g. the skip link) go through Lenis so they land in the right place.
  all<HTMLAnchorElement>('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', () => {
      const target = document.querySelector<HTMLElement>(link.hash)
      if (target) lenis.scrollTo(target, { immediate: true })
    })
  })
}

function reveals() {
  const items = all('[data-reveal]')
  gsap.set(items, { autoAlpha: 0, y: 56 })
  ScrollTrigger.batch(items, {
    start: 'top 88%',
    once: true,
    onEnter: (batch) =>
      gsap.to(batch, { autoAlpha: 1, y: 0, duration: 1.1, ease: 'power3.out', stagger: 0.12, overwrite: true }),
  })
}

function parallax() {
  all('[data-parallax]').forEach((frame) => {
    const media = frame.querySelector('img, video') ?? frame
    const distance = Number(frame.dataset.parallax) || 8
    gsap.fromTo(
      media,
      { yPercent: -distance },
      {
        yPercent: distance,
        ease: 'none',
        scrollTrigger: { trigger: frame, start: 'top bottom', end: 'bottom top', scrub: true },
      }
    )
  })

  // Drift only where the layout staggers (md and up); on phones the mosaic is a swipeable row.
  gsap.matchMedia().add('(min-width: 768px)', () => {
    all('[data-drift]').forEach((el) => {
      gsap.to(el, {
        yPercent: Number(el.dataset.drift) || -10,
        ease: 'none',
        scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true },
      })
    })
  })
}

/** Wraps each word in a span (the text reads the same to assistive technology) and brightens them in turn. */
function scrubText() {
  for (const el of all('[data-scrub-text]')) {
    const words = (el.textContent ?? '').trim().split(/\s+/)
    el.textContent = ''
    const spans = words.map((word, i) => {
      const span = document.createElement('span')
      span.textContent = word
      el.append(span, i < words.length - 1 ? ' ' : '')
      return span
    })
    gsap.fromTo(
      spans,
      { opacity: 0.18 },
      {
        opacity: 1,
        ease: 'none',
        stagger: 0.1,
        scrollTrigger: { trigger: el, start: 'top 85%', end: 'bottom 55%', scrub: true },
      }
    )
  }
}

function photosInView() {
  all('[data-photo]').forEach((photo) => {
    ScrollTrigger.create({
      trigger: photo,
      start: 'top 65%',
      end: 'bottom 35%',
      onToggle: ({ isActive }) => photo.toggleAttribute('data-in-view', isActive),
    })
  })
}

if (motionAllowed(window.matchMedia.bind(window))) {
  gsap.registerPlugin(ScrollTrigger)
  document.documentElement.classList.add('motion')
  smoothScroll()
  reveals()
  parallax()
  scrubText()
  photosInView()
  // Images loading late change the page height; recalculate trigger positions then.
  window.addEventListener('load', () => ScrollTrigger.refresh())
}
