import { useEffect, useState } from 'react'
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

const previews = import.meta.glob<string>('./previews/*.webp', {
  eager: true,
  query: '?inline',
  import: 'default',
})

export const scenePreview = (phase: Phase) => previews[`./previews/${phase}.webp`]
function framePreview(frame: string) {
  return previews[frame.replace('wildlife/', './previews/').replace(/\.png$/, '.webp')] ?? wildlifeSrc(frame)
}

// One request per URL. Failed speculative requests may be retried when the
// user selects the phase. Never wait for an image to commit a palette.
const cache = new Map<string, { ready: Promise<boolean>; image: HTMLImageElement }>()
function warm(src: string, priority: 'low' | 'high') {
  const existing = cache.get(src)
  if (existing) {
    if (priority === 'high') existing.image.fetchPriority = priority
    return existing.ready
  }
  const image = new Image()
  image.decoding = 'async'
  image.fetchPriority = priority
  image.src = src
  const ready = image.decode().then(
    () => true,
    () => {
      cache.delete(src)
      return false
    },
  )
  cache.set(src, { image, ready })
  return ready
}

// WildlifeActor is keyed by phase. Upgrade a pose set together so a slow
// second pose cannot produce a blank body or restart the walking clock.
export function useWildlifeFrames(frames: string[]) {
  const [sources, setSources] = useState(() => frames.map(framePreview))
  useEffect(() => {
    let active = true
    const urls = frames.map(wildlifeSrc)
    Promise.all(urls.map((src) => warm(src, 'high'))).then((ok) => {
      if (active) setSources(urls.map((src, i) => (ok[i] ? src : framePreview(frames[i]))))
    })
    return () => {
      active = false
    }
  }, [frames])
  return sources
}

export function warmPhase(phase: Phase, frames: string[], priority: 'low' | 'high') {
  return Promise.all([sceneSrc(phase), ...frames.map(wildlifeSrc)].map((src) => warm(src, priority)))
}

// Give the current painting, app and weather data a head start. Limit
// speculative traffic to one sky at a time and skip constrained networks.
export function warmOtherSkies(phases: Phase[], frames: (phase: Phase) => string[]) {
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } })
    .connection
  if (connection?.saveData || /2g|3g/.test(connection?.effectiveType ?? '')) return
  let cancelled = false
  const run = async () => {
    for (const phase of phases) {
      if (cancelled || document.hidden) return
      await warmPhase(phase, frames(phase), 'low')
    }
  }
  // Wait for initial assets before background work. Do not block a tap
  // while waiting for this queue, even on a connection that stalls.
  let timer = 0
  const schedule = () => {
    timer = window.setTimeout(run, 350)
  }
  if (document.readyState === 'complete') schedule()
  else window.addEventListener('load', schedule, { once: true })
  return () => {
    cancelled = true
    window.removeEventListener('load', schedule)
    window.clearTimeout(timer)
  }
}
