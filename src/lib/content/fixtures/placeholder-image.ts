import type { Image } from '../types'

/** A self-contained grey SVG data URI, so fixture builds need no network access. */
function placeholderUrl(width: number, height: number): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="#53565a"/></svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}

/**
 * A placeholder image of the given size, offered at `widths` (default: just
 * that size), so fixture builds need no network access and ship no extra files.
 */
export function placeholderImage(alt: string, width: number, height: number, widths: number[] = [width]): Image {
  return {
    url: placeholderUrl(width, height),
    alt,
    width,
    height,
    sources: widths.map((w) => ({ url: placeholderUrl(w, Math.round((height * w) / width)), width: w })),
  }
}
