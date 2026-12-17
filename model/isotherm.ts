import { ISOTHERM } from './params'

const clamp01 = (x: number) => Math.min(1, Math.max(0, x))

/** Equilibrium uptake, g water per g dry gel. RH is a fraction (0–1); values outside are clamped. */
export function uEq(rh: number, scale = 1): number {
  const r = clamp01(rh)
  return (scale * ISOTHERM.a * r) / (1 - ISOTHERM.b * r)
}

/** True when RH lies outside the span the isotherm was fitted on. */
export function isExtrapolated(rh: number): boolean {
  return rh < ISOTHERM.validatedRh[0] || rh > ISOTHERM.validatedRh[1]
}
