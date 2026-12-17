// Where the optimised sky and wildlife images live (made by scripts/optimize-images.mjs),
// and a warm-up so a phase's painting and animal are decoded before they are shown.
import type { Phase } from './Sky'

const base = import.meta.env.BASE_URL
export const SCENE_WIDTHS = [960, 1440, 2048] as const

// The scene box is 108% of the viewport wide and about 112% tall, cropped with object-cover
// on a square painting, so it needs whichever of those is larger, in device pixels. The width
// is chosen once per visit so the background warm-up and the shown image share one file.
// index.html picks the same width for its early preload.
const sceneWidth = (() => {
  const need = Math.max(window.innerWidth * 1.08, window.innerHeight * 1.12) * (window.devicePixelRatio || 1)
  return SCENE_WIDTHS.find((w) => w >= need * 0.9) ?? SCENE_WIDTHS[SCENE_WIDTHS.length - 1]
})()

export const sceneSrc = (p: Phase) => `${base}opt/scenes/${p}-${sceneWidth}.webp`

// 'wildlife/camel-day.png' -> '/thamad/opt/wildlife/camel-day.webp'
export const wildlifeSrc = (frame: string) => `${base}opt/${frame.replace(/\.png$/i, '.webp')}`

const warmed = new Map<string, Promise<void>>()

function warm(src: string): Promise<void> {
  let p = warmed.get(src)
  if (!p) {
    const img = new Image()
    img.decoding = 'async'
    img.src = src
    p = img.decode().catch(() => undefined)
    warmed.set(src, p)
  }
  return p
}

/** Fetch and decode one phase's painting and all of its animal frames. Never rejects. */
export function warmPhase(phase: Phase, frames: string[]): Promise<void> {
  return Promise.all([warm(sceneSrc(phase)), ...frames.map((f) => warm(wildlifeSrc(f)))]).then(() => undefined)
}
