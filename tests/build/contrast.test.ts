import { readFileSync } from 'node:fs'

import { describe, expect, it } from 'vitest'

import { allPages, type Page } from './dist'

/**
 * Colour contrast, WCAG 2.2 AA. axe cannot measure contrast without a layout
 * engine (see a11y.test.ts), so this checks the theme colours directly and
 * where brand red is allowed to appear as text.
 */
const css = readFileSync(new URL('../../src/styles/global.css', import.meta.url), 'utf8')

function themeColor(name: string): string {
  const match = css.match(new RegExp(`--color-${name}:\\s*(#[0-9a-f]{6})`, 'i'))
  if (!match) throw new Error(`No --color-${name} in global.css`)
  return match[1]!
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)) as [number, number, number]
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number]
  return (light + 0.05) / (dark + 0.05)
}

const NORMAL_TEXT = 4.5
const LARGE_TEXT = 3 // also the minimum for focus indicators and form field borders

describe('colour band text pairs', () => {
  const [ink, paper, red, stone, muted] = ['ink', 'paper', 'red', 'stone', 'muted'].map(themeColor) as [
    string,
    string,
    string,
    string,
    string,
  ]

  it.each([
    ['ink text on paper', ink, paper],
    ['muted text on paper', muted, paper],
    ['ink text on stone', ink, stone],
    ['muted text on stone', muted, stone],
    ['paper text on ink', paper, ink],
    ['cool-gray-6 text on ink', themeColor('cool-gray-6'), ink],
    ['paper text on red (footer, buttons)', paper, red],
    ['red text on paper', red, paper],
  ])('%s passes AA', (_, text, background) => {
    expect(contrast(text, background)).toBeGreaterThanOrEqual(NORMAL_TEXT)
  })

  it.each([
    ['red on ink', red, ink],
    ['red on stone', red, stone],
  ])('%s passes AA for large display text and focus outlines', (_, text, background) => {
    expect(contrast(text, background)).toBeGreaterThanOrEqual(LARGE_TEXT)
  })
})

// Tailwind font sizes in px. Large text is at least 24px (18pt) regular.
const FONT_SIZES: Record<string, number> = {
  xs: 12,
  sm: 14,
  base: 16,
  lg: 18,
  xl: 20,
  '2xl': 24,
  '3xl': 30,
  '4xl': 36,
  '5xl': 48,
  '6xl': 60,
  '7xl': 72,
  '8xl': 96,
  '9xl': 128,
}
const LARGE_TEXT_PX = 24

const classes = (page: Page, el: Parameters<Page>[0]) => (page(el).attr('class') ?? '').split(/\s+/)

/** Base (mobile) font size: the unprefixed text-* size on the element or its nearest ancestor. */
function baseFontSize(page: Page, el: Parameters<Page>[0]): number {
  for (let node = page(el); node.length > 0; node = node.parent()) {
    for (const c of classes(page, node.get(0))) {
      const size = c.match(/^text-(.+)$/)?.[1]
      if (size && size in FONT_SIZES) return FONT_SIZES[size]!
    }
  }
  return FONT_SIZES.base!
}

describe('brand red as text', () => {
  const pages = allPages()

  it.each(pages)('%s uses red text only for large display text', (_, page) => {
    page('[class*="text-red"]').each((_, el) => {
      if (!classes(page, el).some((c) => /(^|:)text-red$/.test(c))) return
      expect(baseFontSize(page, el), page.html(el)?.slice(0, 200)).toBeGreaterThanOrEqual(LARGE_TEXT_PX)
    })
  })

  it.each(pages)('%s sets paper text on every red background', (_, page) => {
    page('[class*="bg-red"]').each((_, el) => {
      if (!classes(page, el).includes('bg-red')) return
      expect(classes(page, el), page.html(el)?.slice(0, 200)).toContain('text-paper')
    })
  })

  it.each(pages)('%s puts red text only on paper, stone or ink bands, never on red', (_, page) => {
    page('[data-theme="red"] [class*="text-red"]').each((_, el) => {
      const theme = page(el).closest('[data-theme]').attr('data-theme')
      expect(theme, page.html(el)?.slice(0, 200)).not.toBe('red')
    })
  })
})
