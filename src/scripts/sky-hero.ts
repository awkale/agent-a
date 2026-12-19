/**
 * The homepage sky hero: the Agent A logo sits over a night-sky video, off-white at first,
 * and shifts to red between SKY_COLOR_START and SKY_COLOR_END seconds of the video.
 */
export const SKY_COLOR_START = 3.5
export const SKY_COLOR_END = 9.5

/** #F2EFE8 and #E5242B. */
const OFF_WHITE = [242, 239, 232] as const
const RED = [229, 36, 43] as const

const rgb = ([r, g, b]: readonly [number, number, number] | readonly number[]) => `rgb(${r}, ${g}, ${b})`

export const SKY_OFF_WHITE = rgb(OFF_WHITE)
export const SKY_RED = rgb(RED)

/** The logo's colour at `currentTime` seconds into the video. A bad or negative time counts as the start. */
export function skyLogoColor(currentTime: number): string {
  if (!(currentTime > SKY_COLOR_START)) return SKY_OFF_WHITE
  if (currentTime >= SKY_COLOR_END) return SKY_RED
  const t = (currentTime - SKY_COLOR_START) / (SKY_COLOR_END - SKY_COLOR_START)
  return rgb(OFF_WHITE.map((from, i) => Math.round(from + (RED[i]! - from) * t)))
}

/**
 * Wires up one sky hero: plays the video once, follows its time to colour the logo, holds the last
 * frame, and replays on the button. With reduced motion the video never plays and the logo is red.
 */
export function initSkyHero(root: HTMLElement, reducedMotion: boolean): void {
  const video = root.querySelector<HTMLVideoElement>('[data-sky-video]')
  const replay = root.querySelector<HTMLButtonElement>('[data-sky-replay]')
  const setLogo = (color: string) => root.style.setProperty('--sky-logo', color)
  const setState = (state: string) => root.setAttribute('data-sky-state', state)

  if (reducedMotion || !video) {
    setLogo(SKY_RED)
    setState('still')
    return
  }

  let frame = 0
  const follow = () => {
    setLogo(skyLogoColor(video.currentTime))
    if (!video.paused && !video.ended) frame = requestAnimationFrame(follow)
  }

  video.addEventListener('play', () => {
    setState('playing')
    cancelAnimationFrame(frame)
    follow()
  })
  video.addEventListener('ended', () => {
    setLogo(SKY_RED)
    setState('ended')
  })
  // No file or can't play: leave the poster, the logo red, and nothing to replay.
  video.addEventListener('error', () => {
    setLogo(SKY_RED)
    setState('still')
  })

  replay?.addEventListener('click', () => {
    video.currentTime = 0
    setLogo(SKY_OFF_WHITE)
    video.play().catch(() => undefined)
  })

  setLogo(SKY_OFF_WHITE)
  setState('loading')
  video.play().catch(() => {
    // Autoplay refused: show the first frame; the button starts it.
    setState('ended')
  })
}
