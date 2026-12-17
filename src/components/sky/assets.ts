// Where the optimised sky and wildlife images live (made by scripts/optimize-images.mjs),
// and a warm-up so a phase's painting and animal are decoded before they are shown.
import type { Phase } from './Sky'

const base = import.meta.env.BASE_URL
export const SCENE_WIDTHS = [960, 1440, 2048] as const

// The scene box is 108% of the viewport wide and about 112% tall, cropped with object-cover
// on a square painting, so it needs whichever of those is larger.
export const SCENE_SIZES = 'max(108vw, 112vh)'

export const sceneSrc = (p: Phase) => `${base}opt/scenes/${p}-2048.webp`
export const sceneSrcSet = (p: Phase) => SCENE_WIDTHS.map((w) => `${base}opt/scenes/${p}-${w}.webp ${w}w`).join(', ')

// 'wildlife/camel-day.png' -> '/nada/opt/wildlife/camel-day.webp'
export const wildlifeSrc = (frame: string) => `${base}opt/${frame.replace(/\.png$/i, '.webp')}`

const warmed = new Map<string, Promise<void>>()

function warm(src: string, srcset?: string): Promise<void> {
  const key = srcset ?? src
  let p = warmed.get(key)
  if (!p) {
    const img = new Image()
    img.decoding = 'async'
    if (srcset) { img.sizes = SCENE_SIZES; img.srcset = srcset }
    img.src = src
    p = img.decode().catch(() => undefined)
    warmed.set(key, p)
  }
  return p
}

/** Fetch and decode one phase's painting and all of its animal frames. Never rejects. */
export function warmPhase(phase: Phase, frames: string[]): Promise<void> {
  return Promise.all([warm(sceneSrc(phase), sceneSrcSet(phase)), ...frames.map((f) => warm(wildlifeSrc(f)))]).then(() => undefined)
}
