import { integrateUptake } from './kinetics'

export interface MassReading { ts: Date; grams: number; rh: number /* percent */ }

export interface CleanSeries {
  /** hours since the first reading */
  tH: number[]
  /** water captured, grams, relative to the first reading */
  water: number[]
  rh: number[]
  /** the load cell read below its starting mass by more than the tolerance */
  negativeDrift: boolean
  minWater: number
}

/** Grams below the starting mass that we still treat as load-cell noise. */
export const DRIFT_TOLERANCE_G = 2

/**
 * Zero a night's load-cell series at its first reading.
 * Negative values are kept (never hidden) and flagged when beyond tolerance,
 * because a falling mass with rising humidity means drift, not desorption.
 */
export function cleanSeries(readings: MassReading[]): CleanSeries {
  const r = readings.filter((x) => Number.isFinite(x.grams)).sort((a, b) => +a.ts - +b.ts)
  if (r.length === 0) throw new Error('no readings')
  const t0 = +r[0].ts, g0 = r[0].grams
  const water = r.map((x) => x.grams - g0)
  const minWater = Math.min(...water)
  return {
    tH: r.map((x) => (+x.ts - t0) / 3600000),
    water,
    rh: r.map((x) => x.rh),
    negativeDrift: minWater < -DRIFT_TOLERANCE_G,
    minWater,
  }
}

export interface CalibrationResult {
  tauH: number
  k: number
  rmseGrams: number
  n: number
  warnings: ('negative-drift' | 'too-few-points' | 'tau-at-bound')[]
}

/**
 * Refit τ and the uptake scale k on one night's mass curve by least squares.
 * The model with u0 = 0 is linear in k, so for each τ on a log grid k has a
 * closed form; we keep the τ with the smallest squared error.
 *
 * Interface kept small on purpose so a Bayesian fit can replace it later.
 *
 * @param series     output of cleanSeries, at roughly regular steps
 * @param dryGelGrams gel mass in the tray
 */
export function calibrate(series: CleanSeries, dryGelGrams: number): CalibrationResult {
  const n = series.water.length
  const warnings: CalibrationResult['warnings'] = []
  if (series.negativeDrift) warnings.push('negative-drift')
  if (n < 4) {
    warnings.push('too-few-points')
    return { tauH: NaN, k: NaN, rmseGrams: NaN, n, warnings }
  }
  const dt = series.tH.slice(1).map((t, i) => t - series.tH[i])
  const step = dt.slice().sort((a, b) => a - b)[Math.floor(dt.length / 2)] || 1
  const rh = series.rh.map((v) => v / 100)
  const y = series.water.map((v) => v / dryGelGrams)

  const TAU_MIN = 0.25, TAU_MAX = 12
  let best = { tauH: NaN, k: NaN, sse: Infinity }
  for (let i = 0; i <= 120; i++) {
    const tauH = TAU_MIN * Math.pow(TAU_MAX / TAU_MIN, i / 120)
    const out = integrateUptake(rh.slice(0, -1), tauH, 1, 0, step)
    const m = [0, ...out]
    const smm = m.reduce((a, v) => a + v * v, 0)
    if (smm === 0) continue
    const k = m.reduce((a, v, j) => a + v * y[j], 0) / smm
    const sse = m.reduce((a, v, j) => a + (k * v - y[j]) ** 2, 0)
    if (sse < best.sse) best = { tauH, k, sse }
  }
  if (best.tauH <= TAU_MIN * 1.0001 || best.tauH >= TAU_MAX * 0.9999) warnings.push('tau-at-bound')
  return {
    tauH: best.tauH,
    k: best.k,
    rmseGrams: Math.sqrt(best.sse / n) * dryGelGrams,
    n,
    warnings,
  }
}

/** Forecast error for one night. */
export function forecastError(forecastGrams: number, measuredGrams: number) {
  const absG = forecastGrams - measuredGrams
  return { absG, pct: measuredGrams > 0 ? (absG / measuredGrams) * 100 : null }
}
