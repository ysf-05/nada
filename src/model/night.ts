import { isExtrapolated } from './isotherm'
import { fillGaps, integrateUptake } from './kinetics'
import {
  COLLECTION_EFFICIENCY, ISOTHERM, PLAUSIBILITY_KG_PER_M2_NIGHT, REASON_THRESHOLDS,
  RELEASE_FRACTION, RELEASE_SUN_HOURS, TAU_HOURS, TRAY_DEFAULTS, VERDICT_G_PER_G, type Range,
} from './params'
import { solarElevation } from './sun'
import { nightWindow } from './time'

export interface HourlyWeather {
  time: Date[]
  temp: (number | null)[]
  /** percent, 0–100 */
  rh: (number | null)[]
  dew: (number | null)[]
  /** km/h */
  wind: (number | null)[]
  /** percent */
  cloud: (number | null)[]
}

export interface Tray { dryGelGrams: number; areaM2: number }
export interface Calibration { tauH: number; k: number }

export type Verdict = 'good' | 'fair' | 'poor'
export type ReasonWord = 'humid' | 'moderate' | 'dry' | 'calm' | 'windy' | 'clear' | 'cloudy'

export interface NightPoint {
  time: Date
  /** captured water, grams per tray */
  low: number
  mid: number
  high: number
  rh: number
  temp: number
  wind: number
  cloud: number
  rhFilled: boolean
  extrapolated: boolean
  sunElevation: number
}

export interface NightForecast {
  points: NightPoint[]
  uncover: Date
  close: Date
  /** null when the forecast has too little sun to finish release */
  collect: Date | null
  /** grams captured per tray at close */
  grams: Range
  /** g water per g dry gel at close (mid) */
  gPerG: number
  litres: Range
  verdict: Verdict
  reasons: ReasonWord[]
  kgPerM2: number
  implausible: boolean
  extrapolated: boolean
  filledHours: number
  calibrated: boolean
}

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length)

export function forecastNight(
  w: HourlyWeather,
  site: { lat: number; lon: number },
  now: Date,
  tray: Tray = TRAY_DEFAULTS,
  cal?: Calibration,
): NightForecast {
  const [start, end] = nightWindow(now)
  const idx = w.time.map((t, i) => (t >= start && t <= end ? i : -1)).filter((i) => i >= 0)
  // Need at least 15:00 to 09:00 next day to cover uptake and closing
  if (idx.length < 19) throw new Error('forecast does not cover tonight')

  const time = idx.map((i) => w.time[i])
  const rhGap = fillGaps(idx.map((i) => w.rh[i]))
  const rh = rhGap.values.map((v) => v / 100)
  const temp = fillGaps(idx.map((i) => w.temp[i])).values
  const wind = fillGaps(idx.map((i) => w.wind[i] ?? null)).values
  const cloud = fillGaps(idx.map((i) => w.cloud[i] ?? null)).values
  const elev = time.map((t) => solarElevation(t, site.lat, site.lon))

  // Uncover once the sun is below the horizon (sun on the gel drives release, not uptake)
  let u0 = elev.findIndex((e, i) => i > 0 && e < -1 && elev[i - 1] >= -1)
  if (u0 < 0) u0 = elev.findIndex((e) => e < -1)
  if (u0 < 0) u0 = 0

  // Integrate from uncover to the end; curve value at hour j is uptake after hours u0..j-1
  const run = (scale: number, tau: number) => {
    const out = integrateUptake(rh.slice(u0, -1), tau, scale)
    return time.map((_, j) => (j <= u0 ? 0 : out[j - u0 - 1]))
  }
  // After calibration the band keeps the full recipe-scale spread around k (conservative)
  const k = cal?.k ?? 1
  const scales = [ISOTHERM.scale.low, ISOTHERM.scale.mid, ISOTHERM.scale.high].map((s) => s * k)
  const taus = cal ? [cal.tauH] : [TAU_HOURS.low, TAU_HOURS.mid, TAU_HOURS.high]
  const midRun = run(ISOTHERM.scale.mid * k, cal ? cal.tauH : TAU_HOURS.mid)
  const runs = scales.flatMap((s) => taus.map((tau) => run(s, tau)))
  const lowRun = time.map((_, j) => Math.min(...runs.map((r) => r[j])))
  const highRun = time.map((_, j) => Math.max(...runs.map((r) => r[j])))

  // Close at the mid-case peak, and no later than when the sun clears 5°
  const sunUp = elev.findIndex((e, i) => i > u0 && e > 5)
  const lastClose = sunUp > 0 ? sunUp : time.length - 1
  let close = u0
  for (let j = u0; j <= lastClose; j++) if (midRun[j] > midRun[close]) close = j

  // Collect after enough sunny hours following close
  let sunny = 0
  let collect: number | null = null
  for (let j = close; j < time.length; j++) {
    if (elev[j] > 15 && cloud[j] < 70) sunny++
    if (sunny >= RELEASE_SUN_HOURS) { collect = j + 1 < time.length ? j + 1 : j; break }
  }

  const g = tray.dryGelGrams
  const grams: Range = { low: lowRun[close] * g, mid: midRun[close] * g, high: highRun[close] * g }
  const litres: Range = {
    low: (grams.low * RELEASE_FRACTION.low * COLLECTION_EFFICIENCY.low) / 1000,
    mid: (grams.mid * RELEASE_FRACTION.mid * COLLECTION_EFFICIENCY.mid) / 1000,
    high: (grams.high * RELEASE_FRACTION.high * COLLECTION_EFFICIENCY.high) / 1000,
  }
  const gPerG = midRun[close]
  const verdict: Verdict = gPerG >= VERDICT_G_PER_G.good ? 'good' : gPerG >= VERDICT_G_PER_G.fair ? 'fair' : 'poor'

  const win = (xs: number[]) => xs.slice(u0, close + 1)
  const mRh = mean(win(rh)) * 100, mWind = mean(win(wind)), mCloud = mean(win(cloud))
  const R = REASON_THRESHOLDS
  const reasons: ReasonWord[] = [
    mRh >= R.humidRh ? 'humid' : mRh < R.dryRh ? 'dry' : 'moderate',
    mWind >= R.windyKmh ? 'windy' : 'calm',
    mCloud >= R.cloudyPct ? 'cloudy' : 'clear',
  ]

  const kgPerM2 = grams.mid / 1000 / tray.areaM2
  const points: NightPoint[] = time.map((t, j) => ({
    time: t, low: lowRun[j] * g, mid: midRun[j] * g, high: highRun[j] * g,
    rh: rh[j] * 100, temp: temp[j], wind: wind[j], cloud: cloud[j], rhFilled: rhGap.filled[j], extrapolated: isExtrapolated(rh[j]), sunElevation: elev[j],
  }))

  return {
    points,
    uncover: time[u0],
    close: time[close],
    collect: collect === null ? null : time[collect],
    grams, gPerG, litres, verdict, reasons, kgPerM2,
    implausible: kgPerM2 > PLAUSIBILITY_KG_PER_M2_NIGHT,
    extrapolated: points.slice(u0, close + 1).some((p) => p.extrapolated),
    filledHours: rhGap.filled.filter(Boolean).length,
    calibrated: !!cal,
  }
}
