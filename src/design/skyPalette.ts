// Sky colours keyed by solar elevation (degrees). Interpolated linearly.
type RGB = [number, number, number]
interface Stop { el: number; top: RGB; mid: RGB; low: RGB; glow: number; stars: number; dune: [RGB, RGB, RGB] }

const hex = (h: string): RGB => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB

const STOPS: Stop[] = [
  { el: -90, top: hex('#060a1c'), mid: hex('#10173a'), low: hex('#1f2150'), glow: 0, stars: 1,
    dune: [hex('#241b31'), hex('#1b1527'), hex('#120e1d')] },
  { el: -18, top: hex('#060a1c'), mid: hex('#10173a'), low: hex('#1f2150'), glow: 0.04, stars: 1,
    dune: [hex('#241b31'), hex('#1b1527'), hex('#120e1d')] },
  { el: -10, top: hex('#0a1030'), mid: hex('#1e2456'), low: hex('#4e3a68'), glow: 0.25, stars: 0.6,
    dune: [hex('#3a2839'), hex('#2c1f30'), hex('#1d1524')] },
  { el: -4, top: hex('#141c4a'), mid: hex('#463a70'), low: hex('#d29658'), glow: 0.75, stars: 0.15,
    dune: [hex('#7a4f52'), hex('#5e3b44'), hex('#3d2833')] },
  { el: 3, top: hex('#1f2c5e'), mid: hex('#6a5679'), low: hex('#d9a262'), glow: 0.75, stars: 0,
    dune: [hex('#b9806f'), hex('#94605c'), hex('#6a4247')] },
  // Daytime stays deep enough for ivory text to read outdoors
  { el: 15, top: hex('#1c2f5a'), mid: hex('#3d5079'), low: hex('#8d7a80'), glow: 0.22, stars: 0,
    dune: [hex('#a8736b'), hex('#8a5a57'), hex('#643f45')] },
  { el: 90, top: hex('#1b3059'), mid: hex('#3a4e78'), low: hex('#86787f'), glow: 0.12, stars: 0,
    dune: [hex('#a8736b'), hex('#8a5a57'), hex('#643f45')] },
]

const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const mix = (a: RGB, b: RGB, t: number): string =>
  `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], t))).join(' ')})`

export interface SkyColours { top: string; mid: string; low: string; glow: number; stars: number; dune: [string, string, string] }

export function skyFor(elevation: number): SkyColours {
  const el = Math.max(-90, Math.min(90, elevation))
  let i = STOPS.findIndex((s) => s.el >= el)
  if (i <= 0) i = 1
  const a = STOPS[i - 1], b = STOPS[i]
  const t = (el - a.el) / (b.el - a.el)
  return {
    top: mix(a.top, b.top, t),
    mid: mix(a.mid, b.mid, t),
    low: mix(a.low, b.low, t),
    glow: lerp(a.glow, b.glow, t),
    stars: lerp(a.stars, b.stars, t),
    dune: [0, 1, 2].map((k) => mix(a.dune[k], b.dune[k], t)) as [string, string, string],
  }
}
