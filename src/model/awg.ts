import type { Range } from './params'

/**
 * Water-from-air machine (AWG) model: a cooling-coil condenser anchored to a maker's rated point.
 *
 * Output per hour = rated/24 × (w − w_coil) / (w_rated − w_coil), held between 0 and the maker's
 * stated maximum ("up to 220 L/day"), where w is the humidity ratio of the inlet air and w_coil
 * that of saturated air at the coil temperature. It assumes constant airflow, so it is likely
 * OPTIMISTIC in hot, dry air, where real machines spend more of their cooling on sensible heat.
 * Outside the maker's operating range it makes 0.
 */

export const AWG_SOURCE = {
  label: 'Watergen GEN-M1 specification sheet (maker)',
  url: 'https://www.watergen.com/wp-content/uploads/2020/10/Watergen-GEN-M1-Spec.pdf',
}

/** SOURCE: the maker's brochure gives the machine's output as "up to 220 liters per day". */
export const AWG_MAX_SOURCE = {
  label: 'Watergen GEN-M1 brochure (maker)',
  url: 'https://www.watergen.com/wp-content/uploads/2021/11/GEN-M1-Brochure.pdf',
}

/** SOURCE: AWG_SOURCE. 220 L/day at 26.6 °C, 60% RH; 350 Wh/L; runs at 15–40 °C and RH ≥ 15%. */
export const AWG_GEN_M1 = {
  name: 'Watergen GEN-M1',
  ratedLPerDay: 220,
  /** SOURCE: AWG_MAX_SOURCE ("up to 220 L/day") */
  maxLPerDay: 220,
  ratedTempC: 26.6,
  ratedRh: 60,
  whPerLRated: 350,
  minTempC: 15,
  maxTempC: 40,
  minRh: 15,
}

/**
 * Coil (evaporator) temperature, °C. ASSUMPTION: typical refrigeration-dehumidifier coil
 * temperatures; no maker figure. A warmer coil condenses less in dry air (the low case).
 */
export const AWG_COIL_C: Range = { low: 10, mid: 7, high: 4 }

const P_HPA = 1013.25

/** Saturation vapour pressure over water, hPa (Magnus form, Alduchov & Eskridge 1996 coefficients). */
export function satVapourHpa(tC: number): number {
  return 6.1094 * Math.exp((17.625 * tC) / (tC + 243.04))
}

/** Humidity ratio, kg water per kg dry air. RH in percent. */
export function humidityRatio(tC: number, rhPct: number): number {
  const e = (Math.max(0, Math.min(100, rhPct)) / 100) * satVapourHpa(tC)
  return (0.622 * e) / (P_HPA - e)
}

/** Litres produced in one hour by one machine at the given air, for a coil temperature. */
export function awgLitresPerHour(tC: number, rhPct: number, coilC: number, unit = AWG_GEN_M1): number {
  if (!(tC >= unit.minTempC && tC <= unit.maxTempC && rhPct >= unit.minRh)) return 0
  const wCoil = humidityRatio(coilC, 100)
  const wRated = humidityRatio(unit.ratedTempC, unit.ratedRh)
  const f = (humidityRatio(tC, rhPct) - wCoil) / (wRated - wCoil)
  if (!(f > 0)) return 0
  return Math.min((unit.ratedLPerDay / 24) * f, unit.maxLPerDay / 24)
}

/**
 * ASSUMPTION: the machine draws the power of its rated point (350 Wh/L × 220 L/day ÷ 24 h ≈ 3.2 kW)
 * for every hour it is running and condensing. The spec sheet also lists 2.2 kW nominal and 3.5 kW
 * peak; the rated-point figure is used because it is the one tied to an output.
 */
export const AWG_RUN_KW = (AWG_GEN_M1.whPerLRated * AWG_GEN_M1.ratedLPerDay) / 24 / 1000

/** kWh used in one hour (0 when the machine is idle). */
export function awgKwhPerHour(tC: number, rhPct: number, coilC: number, unit = AWG_GEN_M1): number {
  return awgLitresPerHour(tC, rhPct, coilC, unit) > 0 ? (unit.whPerLRated * unit.ratedLPerDay) / 24 / 1000 : 0
}

/** SOURCE: Masdar's seawater desalination pilots used less than 3.6 kWh per m³ of water. */
export const DESAL_SWRO = {
  kwhPerM3: 3.6,
  label: 'Masdar renewable-energy desalination pilot factsheet',
  url: 'https://masdar.ae/-/media/corporate/projects/downloads/renewable-energy-desalination-pilot/desal-factsheet.pdf',
}
