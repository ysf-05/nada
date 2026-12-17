import { DRIFT_TOLERANCE_G } from './calibrate'
import { atLocal, localParts } from './time'

/** One load-cell reading as posted by a tray: {device_id, ts, grams, rh, temp_c}. */
export interface Reading {
  device_id: string
  /** ISO 8601 or epoch ms */
  ts: string | number
  grams: number
  rh: number
  temp_c: number
}

export interface NightYield {
  /** local date the night starts on, YYYY-MM-DD */
  night: string
  /** water captured from air: peak mass minus the evening baseline, grams */
  captured: number
  baselineAt: Date
  peakAt: Date
  n: number
  negativeDrift: boolean
}

const pad = (n: number) => String(n).padStart(2, '0')
export const nightKey = (y: number, mo: number, d: number) => `${y}-${pad(mo)}-${pad(d)}`

/** The local night a timestamp belongs to (nights run 15:00 to 12:00 next day). */
export function nightOf(t: Date): string | null {
  const p = localParts(t)
  if (p.h >= 15) return nightKey(p.y, p.mo, p.d)
  if (p.h < 12) {
    const prev = localParts(new Date(atLocal(p.y, p.mo, p.d, 12).getTime() - 86400000))
    return nightKey(prev.y, prev.mo, prev.d)
  }
  return null
}

/**
 * Measured overnight capture per night.
 * Baseline = lowest mass between 15:00 and 22:00 (the dry, freshly uncovered tray);
 * peak = highest mass after the baseline, up to 12:00 the next day.
 * A reading more than the drift tolerance below the baseline after it is flagged.
 */
export function nightlyYields(readings: Reading[]): NightYield[] {
  const groups = new Map<string, { t: Date; g: number; h: number }[]>()
  for (const r of readings) {
    const t = new Date(r.ts)
    if (!Number.isFinite(+t) || !Number.isFinite(r.grams)) continue
    const k = nightOf(t)
    if (!k) continue
    const arr = groups.get(k) ?? []
    arr.push({ t, g: r.grams, h: localParts(t).h })
    groups.set(k, arr)
  }
  const out: NightYield[] = []
  for (const [night, raw] of [...groups.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    const xs = raw.sort((a, b) => +a.t - +b.t)
    const evening = xs.filter((x) => x.h >= 15 && x.h < 22)
    if (evening.length === 0) continue
    const base = evening.reduce((m, x) => (x.g < m.g ? x : m))
    const after = xs.filter((x) => x.t >= base.t)
    const peak = after.reduce((m, x) => (x.g > m.g ? x : m))
    out.push({
      night,
      captured: peak.g - base.g,
      baselineAt: base.t,
      peakAt: peak.t,
      n: xs.length,
      negativeDrift: after.some((x) => x.g < base.g - DRIFT_TOLERANCE_G),
    })
  }
  return out
}
