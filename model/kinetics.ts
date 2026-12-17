import { uEq } from './isotherm'

/**
 * First-order approach to equilibrium, du/dt = (k·u_eq(RH) − u) / τ.
 * Solved exactly per step with RH held constant over the step, so any τ > 0 is stable.
 * u can fall when RH drops (desorption).
 *
 * @param rh  RH fraction per step (already gap-filled)
 * @param tauH time constant in hours
 * @param k   scale on u_eq
 * @param u0  starting uptake, g/g
 * @param dtH step length in hours
 * @returns u at the end of each step (same length as rh)
 */
export function integrateUptake(rh: number[], tauH: number, k = 1, u0 = 0, dtH = 1): number[] {
  if (!(tauH > 0)) throw new Error('tau must be positive')
  const decay = Math.exp(-dtH / tauH)
  const out: number[] = []
  let u = u0
  for (const r of rh) {
    const target = uEq(r, k)
    u = target + (u - target) * decay
    out.push(u)
  }
  return out
}

/**
 * Fill missing values (null/NaN) by linear interpolation; ends hold the nearest value.
 * Returns the filled series and which indices were filled.
 */
export function fillGaps(xs: (number | null | undefined)[]): { values: number[]; filled: boolean[] } {
  const n = xs.length
  const ok = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
  const idx = xs.map((v, i) => (ok(v) ? i : -1)).filter((i) => i >= 0)
  if (idx.length === 0) throw new Error('no valid values')
  const values = new Array<number>(n)
  const filled = xs.map((v) => !ok(v))
  for (let i = 0; i < n; i++) {
    const v = xs[i]
    if (ok(v)) { values[i] = v; continue }
    const prev = [...idx].reverse().find((j) => j < i)
    const next = idx.find((j) => j > i)
    if (prev === undefined) values[i] = xs[next!] as number
    else if (next === undefined) values[i] = xs[prev] as number
    else {
      const a = xs[prev] as number, b = xs[next] as number
      values[i] = a + ((b - a) * (i - prev)) / (next - prev)
    }
  }
  return { values, filled }
}
