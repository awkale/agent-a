import { experimental_AstroContainer as AstroContainer } from 'astro/container'
import * as cheerio from 'cheerio'
import { beforeAll, describe, expect, it } from 'vitest'
import Photo from '../../src/components/Photo.astro'
import { fixturePhotos } from '../../src/lib/content/fixtures/photos'

let container: AstroContainer

beforeAll(async () => {
  container = await AstroContainer.create()
})

async function render(props: Record<string, unknown>) {
  const html = await container.renderToString(Photo, { props })
  return cheerio.load(html)
}

describe('Photo', () => {
  const photo = fixturePhotos.cityAtDusk

  it('is black-and-white at 3:2 by default', async () => {
    const $ = await render({ photo })
    expect($('[data-photo]').attr('data-treatment')).toBe('mono')
    expect($('[data-photo]').attr('data-ratio')).toBe('3:2')
    expect($('[data-photo] > div').attr('style')).toContain(
      'aspect-ratio: 3 / 2'
    )
  })

  it('offers the red duotone treatment', async () => {
    const $ = await render({ photo, treatment: 'duotone' })
    expect($('[data-photo]').attr('data-treatment')).toBe('duotone')
  })

  it.each([
    ['3:2', '3 / 2', 1920, 1280],
    ['1:1', '1 / 1', 1920, 1920],
    ['4:5', '4 / 5', 1920, 2400],
  ])('crops to %s', async (ratio, css, width, height) => {
    const $ = await render({ photo, ratio })
    expect($('[data-photo] > div').attr('style')).toContain(
      `aspect-ratio: ${css}`
    )
    expect(Number($('img').attr('width'))).toBe(width)
    expect(Number($('img').attr('height'))).toBe(height)
  })

  it('lazy-loads by default and loads eagerly with priority (for heroes)', async () => {
    expect((await render({ photo }))('img').attr('loading')).toBe('lazy')
    const $ = await render({ photo, priority: true })
    expect($('img').attr('loading')).toBe('eager')
    expect($('img').attr('fetchpriority')).toBe('high')
  })

  it('shows a credit only when the Photo has one, linked when it has a URL', async () => {
    const linked = await render({ photo })
    expect(linked('[data-photo-credit] a').attr('href')).toBe(photo.credit!.url)
    expect(linked('[data-photo-credit]').text()).toContain(photo.credit!.name)

    const unlinked = await render({ photo: fixturePhotos.paperTexture })
    expect(unlinked('[data-photo-credit]').text()).toContain(
      'Credit Without Link'
    )
    expect(unlinked('[data-photo-credit] a')).toHaveLength(0)

    const none = await render({ photo: fixturePhotos.studioWhiteboard })
    expect(none('[data-photo-credit]')).toHaveLength(0)
  })
})
