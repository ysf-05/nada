import { humidityRatio } from './awg'
import { fillGaps } from './kinetics'
import type { Range } from './params'
import { dayKey, type ClimateSeries, type DailyValue } from './climate'

/**
 * Air-conditioning condensate: the water a building's cooling coil already pulls out of the
 * outdoor (fresh) air it brings in, which is usually drained away.
 *
 * Litres per hour = air density × fresh-air flow × (w_outdoor − w_coil), when the AC is cooling and
 * the outdoor air holds more water than saturated air leaving the coil. This is the method of the
 * KAUST condensate feasibility study (CONDENSATE_SOURCE). It counts the fresh air only: water from
 * people and cooking inside is left out, so it is a floor for buildings with many occupants.
 */

export const CONDENSATE_SOURCE = {
  label: 'KAUST, Feasibility study on condensate water (method: outdoor-air flow × moisture removed, 1.2 kg/m³, 11 °C air off the coil)',
  url: 'https://sustainabilitysdgs.kaust.edu.sa/assets/pdf/sdg6_evd/FeasibilityStudy%20on%20Condensate%20Water%20rev1.pdf',
}

/** SOURCE: a UAE household split AC unit drains about 10 to 15 litres a day (reported, not measured by Thamad). */
export const SPLIT_UNIT_SOURCE = {
  label: 'CairoScene report of an Emirati AC-water tree-planting initiative',
  url: 'https://cairoscene.com/Buzz/Emirati-Initiative-Utilises-AC-Water-to-Plant-Five-Trees-Per-Household',
}

/** SOURCE: CONDENSATE_SOURCE uses 1.2 kg of air per m³. */
export const AIR_DENSITY_KG_M3 = 1.2

/**
 * Temperature of the saturated air leaving the cooling coil, °C. Mid = the KAUST study's 11 °C design
 * point (SOURCE); low and high are an ASSUMPTION (a warmer coil removes less water).
 */
export const COIL_OFF_C: Range = { low: 13, mid: 11, high: 9 }

/** ASSUMPTION: the AC is cooling whenever the outdoor air is at or above this temperature, °C. */
export const COOLING_ON_C = 22

/** Fresh-air flow the results are stored for, m³ per hour; the app scales them linearly. */
export const REF_FLOW_M3H = 1000

/** Hours (local, 0 = midnight) the fresh air runs. */
export const SCHEDULES = {
  allDay: Array.from({ length: 24 }, (_, h) => h),
  /** 07:00 to 18:00, a school or office day */
  day: Array.from({ length: 11 }, (_, i) => i + 7),
} as const
export type Schedule = keyof typeof SCHEDULES

export function condensateLitresPerHour(tC: number, rhPct: number, coilOffC: number, flowM3h = REF_FLOW_M3H): number {
  if (!(tC >= COOLING_ON_C)) return 0
  const dw = humidityRatio(tC, rhPct) - humidityRatio(coilOffC, 100)
  return dw > 0 ? dw * AIR_DENSITY_KG_M3 * flowM3h : 0
}

/** Litres of condensate per local day for a schedule. Days with more than 3 missing hours are skipped. */
export function dailyCondensate(s: ClimateSeries, schedule: Schedule, flowM3h = REF_FLOW_M3H): DailyValue[] {
  const days = Math.floor(s.temp.length / 24)
  const hours = SCHEDULES[schedule]
  const out: DailyValue[] = []
  for (let d = 0; d < days; d++) {
    const t = s.temp.slice(d * 24, d * 24 + 24), r = s.rh.slice(d * 24, d * 24 + 24)
    if (t.filter((x) => x === null).length + r.filter((x) => x === null).length > 3) continue
    const tf = fillGaps(t).values, rf = fillGaps(r).values
    const v = { low: 0, mid: 0, high: 0 }
    for (const k of ['low', 'mid', 'high'] as const) for (const h of hours) v[k] += condensateLitresPerHour(tf[h], rf[h], COIL_OFF_C[k], flowM3h)
    out.push({ date: dayKey(s, d), v })
  }
  return out
}

/** SOURCE: Abu Dhabi uses about 20 times the natural recharge of its groundwater (1,870 million m³ in 2023). */
export const GROUNDWATER_SOURCE = {
  label: 'Gulf Today, Aug 2025: groundwater meets 71% of Abu Dhabi’s water needs',
  url: 'https://www.gulftoday.ae/news/2025/08/05/groundwater-meets-71-per-cent-of-abu-dhabis-total-water-needs',
}

/** SOURCE: a 1 m² dew, fog and rain collector measured in Abu Dhabi gathered almost no water. */
export const DEW_SOURCE = {
  label: 'Sizirici 2019, Dew, fog and rain collector in a hyper-arid climate: case study in Abu Dhabi',
  url: 'https://khazna.ku.ac.ae/en/publications/dew-fog-and-rain-collector-in-a-hyper-arid-climate-case-study-in-/',
}
