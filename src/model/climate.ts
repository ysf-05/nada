import { awgKwhPerHour, awgLitresPerHour, AWG_COIL_C, AWG_GEN_M1 } from './awg'
import { fillGaps, integrateUptake } from './kinetics'
import { forecastNight, type HourlyWeather } from './night'
import {
  COLLECTION_EFFICIENCY, ISOTHERM, RELEASE_FRACTION, TAU_HOURS, TRAY_DEFAULTS, type Range,
} from './params'
import { atLocal, parseLocalTimes } from './time'

/** Hourly local-time climate record for one site (no daylight saving in Asia/Dubai). */
export interface ClimateSeries {
  site: string
  lat: number
  lon: number
  /** UTC instant of the first hour (00:00 local) */
  start: Date
  temp: (number | null)[]
  rh: (number | null)[]
  wind: (number | null)[]
  cloud: (number | null)[]
}

/** The compact file written by scripts/fetch-climate.mjs. */
export interface ClimateFile {
  site: string; lat: number; lon: number; start: string; hours: number
  temp10: (number | null)[]; rh: (number | null)[]; wind10: (number | null)[]; cloud: (number | null)[]
}

export function decodeClimate(f: ClimateFile): ClimateSeries {
  const scale = (xs: (number | null)[], d: number) => xs.map((v) => (v === null ? null : v / d))
  const [start] = parseLocalTimes([f.start], 4 * 3600)
  if (!f.start.endsWith('T00:00')) throw new Error('climate file must start at local midnight')
  return { site: f.site, lat: f.lat, lon: f.lon, start, temp: scale(f.temp10, 10), rh: f.rh, wind: scale(f.wind10, 10), cloud: f.cloud }
}

/** Local calendar date (YYYY-MM-DD) of day index d. */
export function dayKey(s: ClimateSeries, d: number): string {
  return new Date(s.start.getTime() + 4 * 3600_000 + d * 86400_000).toISOString().slice(0, 10)
}
export const monthOf = (key: string) => +key.slice(5, 7)
export const yearOf = (key: string) => +key.slice(0, 4)

const RANGE_KEYS = ['low', 'mid', 'high'] as const

export interface DailyValue { date: string; v: Range }

/** kWh one machine uses per local day (mid coil), on the same days as dailyAwg. */
export function dailyAwgKwh(s: ClimateSeries, unit = AWG_GEN_M1): DailyValue[] {
  const days = Math.floor(s.temp.length / 24)
  const out: DailyValue[] = []
  for (let d = 0; d < days; d++) {
    const t = s.temp.slice(d * 24, d * 24 + 24), r = s.rh.slice(d * 24, d * 24 + 24)
    if (t.filter((x) => x === null).length + r.filter((x) => x === null).length > 3) continue
    const tf = fillGaps(t).values, rf = fillGaps(r).values
    const v = { low: 0, mid: 0, high: 0 }
    for (const k of RANGE_KEYS) for (let h = 0; h < 24; h++) v[k] += awgKwhPerHour(tf[h], rf[h], AWG_COIL_C[k], unit)
    out.push({ date: dayKey(s, d), v })
  }
  return out
}

/** Litres per machine per local day. Days with more than 3 missing hours are skipped. */
export function dailyAwg(s: ClimateSeries, unit = AWG_GEN_M1): DailyValue[] {
  const days = Math.floor(s.temp.length / 24)
  const out: DailyValue[] = []
  for (let d = 0; d < days; d++) {
    const t = s.temp.slice(d * 24, d * 24 + 24), r = s.rh.slice(d * 24, d * 24 + 24)
    const missing = t.filter((x) => x === null).length + r.filter((x) => x === null).length
    if (missing > 3) continue
    const tf = fillGaps(t).values, rf = fillGaps(r).values
    const v = { low: 0, mid: 0, high: 0 }
    for (const k of RANGE_KEYS) for (let h = 0; h < 24; h++) v[k] += awgLitresPerHour(tf[h], rf[h], AWG_COIL_C[k], unit)
    out.push({ date: dayKey(s, d), v })
  }
  return out
}

export interface TrayNight {
  date: string
  /** grams captured per tray, closing at the peak with perfect knowledge of the night */
  perfect: Range
  /** grams captured per tray with a fixed 18:00 to 07:00 timer */
  timer: Range
  /**
   * grams captured per tray (mid case) by the best possible single window between 15:00 and 09:00,
   * found by trying every open and close hour with the real weather: a true upper bound for any
   * schedule that opens and closes the tray once a night
   */
  best: number
  /** litres of liquid collected per tray (perfect-close capture × r × c) */
  litres: Range
}

/** Every night in the record, for a 100 g tray, by Thamad's model. */
export function nightlyTray(s: ClimateSeries, tray = TRAY_DEFAULTS): TrayNight[] {
  const days = Math.floor(s.rh.length / 24)
  const out: TrayNight[] = []
  const combos = [ISOTHERM.scale.low, ISOTHERM.scale.mid, ISOTHERM.scale.high]
    .flatMap((sc) => [TAU_HOURS.low, TAU_HOURS.mid, TAU_HOURS.high].map((tau) => [sc, tau] as const))
  for (let d = 0; d + 1 < days; d++) {
    const a = d * 24 + 15, b = d * 24 + 42 // 15:00 on day d to 18:00 next day
    if (b >= s.rh.length) break
    const rhSlice = s.rh.slice(a, b + 1)
    if (rhSlice.filter((x) => x === null).length > 3) continue
    const time = Array.from({ length: b - a + 1 }, (_, i) => new Date(s.start.getTime() + (a + i) * 3600_000))
    const w: HourlyWeather = {
      time, temp: s.temp.slice(a, b + 1), rh: rhSlice, dew: rhSlice.map(() => null),
      wind: s.wind.slice(a, b + 1), cloud: s.cloud.slice(a, b + 1),
    }
    const date = dayKey(s, d)
    const [y, mo, dd] = date.split('-').map(Number)
    let n
    try { n = forecastNight(w, s, atLocal(y, mo, dd, 12), tray) } catch { continue }
    // Timer: 18:00 (index 3) to 07:00 next day (index 16); value after hours 18..06
    const rh = fillGaps(rhSlice).values.slice(3, 16).map((v) => v / 100)
    const runs = combos.map(([sc, tau]) => integrateUptake(rh, tau, sc).at(-1)! * tray.dryGelGrams)
    const timer = { low: Math.min(...runs), mid: integrateUptake(rh, TAU_HOURS.mid, ISOTHERM.scale.mid).at(-1)! * tray.dryGelGrams, high: Math.max(...runs) }
    out.push({ date, perfect: n.grams, timer, best: bestWindow(fillGaps(rhSlice).values.map((v) => v / 100)) * tray.dryGelGrams, litres: n.litres })
  }
  return out
}

/**
 * Most uptake (g per g of gel, mid case) from any one open/close window within the first 18 hours
 * of a 15:00-start hourly RH series (so closing by 09:00). Exhaustive over all windows.
 */
export function bestWindow(rh: number[], last = 18): number {
  let best = 0
  for (let o = 0; o < Math.min(last, rh.length); o++) {
    for (const u of integrateUptake(rh.slice(o, last), TAU_HOURS.mid, ISOTHERM.scale.mid)) if (u > best) best = u
  }
  return best
}

/** Quantile by linear interpolation; q in 0..1. */
export function quantile(xs: number[], q: number): number {
  if (xs.length === 0) return NaN
  const v = [...xs].sort((a, b) => a - b)
  const pos = (v.length - 1) * q
  const lo = Math.floor(pos), hi = Math.ceil(pos)
  return v[lo] + (v[hi] - v[lo]) * (pos - lo)
}

export interface MonthStats {
  month: number
  days: number
  /** median day */
  p50: Range
  /** reached or exceeded on 90% of days (10th percentile) */
  p90: Range
  mean: Range
}

/** Monthly P50 / P90 / mean of a daily series, optionally only for some years. */
export function monthlyStats(daily: DailyValue[], years?: (y: number) => boolean): MonthStats[] {
  return Array.from({ length: 12 }, (_, i) => {
    const m = i + 1
    const sel = daily.filter((x) => monthOf(x.date) === m && (!years || years(yearOf(x.date))))
    const r = (f: (xs: number[]) => number): Range => ({
      low: f(sel.map((x) => x.v.low)), mid: f(sel.map((x) => x.v.mid)), high: f(sel.map((x) => x.v.high)),
    })
    return {
      month: m, days: sel.length,
      p50: r((xs) => quantile(xs, 0.5)),
      p90: r((xs) => quantile(xs, 0.1)),
      mean: r((xs) => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length)),
    }
  })
}

/**
 * Measure-correlate-predict, simplest form: the ratio of measured to modelled water over the
 * nights both exist, applied to the long-term record. Needs at least `minNights` paired nights.
 */
export function correctionFactor(pairs: { measured: number; modelled: number }[], minNights = 3): { k: number; nights: number } | null {
  const ok = pairs.filter((p) => p.modelled > 0 && p.measured >= 0)
  if (ok.length < minNights) return null
  const m = ok.reduce((a, p) => a + p.measured, 0), f = ok.reduce((a, p) => a + p.modelled, 0)
  return { k: m / f, nights: ok.length }
}

export interface PlanScore { units: number; shortDays: number; tankEmptyDays: number; days: number }

/**
 * Score a whole-number plan on a daily series: share of days output < need, and share of days a
 * tank (starting full, refilled only by the units) runs empty.
 */
/** `extra`: water from another source on the same days (e.g. AC condensate), added to the machines'. */
export function scorePlan(dailyPerUnit: number[], units: number, needPerDay: number, tankLitres: number, extra?: number[]): PlanScore {
  let tank = tankLitres, short = 0, empty = 0
  for (let i = 0; i < dailyPerUnit.length; i++) {
    const made = dailyPerUnit[i] * units + (extra?.[i] ?? 0)
    if (made < needPerDay) short++
    tank = Math.min(tankLitres, tank + made - needPerDay)
    if (tank < 0) { empty++; tank = 0 }
  }
  return { units, shortDays: short / dailyPerUnit.length, tankEmptyDays: empty / dailyPerUnit.length, days: dailyPerUnit.length }
}

export const unitsFor = (need: number, perUnit: number) => (perUnit > 0 ? Math.ceil(need / perUnit) : Infinity)

/** Litres of liquid per tray from grams captured, as in night.ts. */
export function liquidFromGrams(g: Range): Range {
  return {
    low: (g.low * RELEASE_FRACTION.low * COLLECTION_EFFICIENCY.low) / 1000,
    mid: (g.mid * RELEASE_FRACTION.mid * COLLECTION_EFFICIENCY.mid) / 1000,
    high: (g.high * RELEASE_FRACTION.high * COLLECTION_EFFICIENCY.high) / 1000,
  }
}

/**
 * Storage needed so a supply never runs short over a daily record (sequent-peak method):
 * the largest running deficit of need over output, in litres.
 */
export function storageNeeded(dailyPerUnit: number[], units: number, needPerDay: number, extra?: number[]): number {
  let k = 0, max = 0
  for (let i = 0; i < dailyPerUnit.length; i++) {
    k = Math.max(0, k + needPerDay - dailyPerUnit[i] * units - (extra?.[i] ?? 0))
    if (k > max) max = k
  }
  return max
}

export interface WaterBudget {
  days: number
  /** litres over all days: water from the second source (e.g. AC), from machines, and the need left unmet */
  fromExtra: number
  fromMachines: number
  openingUsed: number
  unmet: number
}

/**
 * Replays the record day by day, like scorePlan, and splits the water delivered: the second source
 * (`extra`, e.g. AC condensate) is used first, machines and the tank cover the rest, and whatever
 * the tank cannot cover is unmet (it must come from a well, a tanker or the network).
 */
export function waterBudget(dailyPerUnit: number[], units: number, needPerDay: number, tankLitres: number, extra?: number[]): WaterBudget {
  // Match scorePlan's full start, but never credit initial inventory to a machine.
  // Dispatch AC first (including stored AC), then machine water, then opening
  // inventory. Preferentially retain AC surplus when the tank overflows.
  let initial = tankLitres, acStock = 0, machineStock = 0
  let fromExtra = 0, fromMachines = 0, unmet = 0, openingUsed = 0
  for (let i = 0; i < dailyPerUnit.length; i++) {
    acStock += extra?.[i] ?? 0
    machineStock += dailyPerUnit[i] * units
    const ac = Math.min(needPerDay, acStock)
    const machine = Math.min(needPerDay - ac, machineStock)
    const draw = Math.min(needPerDay - ac - machine, initial)
    openingUsed += draw
    initial -= draw
    fromExtra += ac
    fromMachines += machine
    unmet += needPerDay - ac - machine - draw
    acStock = Math.min(tankLitres, acStock - ac)
    machineStock = Math.min(tankLitres - acStock, machineStock - machine)
    initial = Math.min(initial, tankLitres - acStock - machineStock)
  }
  return { days: dailyPerUnit.length, fromExtra, fromMachines, unmet, openingUsed }
}
