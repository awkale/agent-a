import type { Image } from '../types'

/**
 * A self-contained grey SVG of the given size, so fixture builds need no
 * network access and ship no extra files.
 */
export function placeholderImage(
  alt: string,
  width: number,
  height: number
): Image {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="#53565a"/></svg>`
  return {
    url: `data:image/svg+xml,${encodeURIComponent(svg)}`,
    alt,
    width,
    height,
  }
}
