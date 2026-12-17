import { forecastNight, type HourlyWeather, type NightForecast, type Tray } from './night'
import type { Range } from './params'
import { atLocal, localParts } from './time'

/** Every whole night the forecast covers, starting with tonight. */
export function forecastNights(w: HourlyWeather, site: { lat: number; lon: number }, now: Date, tray: Tray, max = 16): NightForecast[] {
  const out: NightForecast[] = []
  const p = localParts(now)
  const firstDay = p.h < 6 ? -1 : 0
  for (let d = firstDay; out.length < max && d < firstDay + max; d++) {
    const noon = new Date(atLocal(p.y, p.mo, p.d, 12).getTime() + d * 86400000)
    try { out.push(forecastNight(w, site, noon, tray)) } catch { break }
  }
  return out
}

export interface KitResult {
  /** trays: low = with the high-yield case, high = with the low-yield case */
  trays: Range
  /** litres expected over all nights using the mid tray count */
  litres: Range
  /** litres per tray per night averaged over forecast nights */
  perTrayNight: Range
  forecastNightsUsed: number
}

/**
 * Size a kit for a total water need over `nights`.
 * Per-tray yield is the mean of the forecast nights (liquid collected, so r and c apply).
 */
export function sizeKit(needLitres: number, nights: number, perNight: Range[]): KitResult | null {
  if (!(needLitres > 0) || !(nights >= 1) || perNight.length === 0) return null
  const avg = (k: keyof Range) => perNight.reduce((a, r) => a + r[k], 0) / perNight.length
  const per: Range = { low: avg('low'), mid: avg('mid'), high: avg('high') }
  const trays = (y: number) => (y > 0 ? Math.ceil(needLitres / (y * nights)) : Infinity)
  const t: Range = { low: trays(per.high), mid: trays(per.mid), high: trays(per.low) }
  const n = Number.isFinite(t.mid) ? t.mid : 0
  return {
    trays: t,
    litres: { low: n * per.low * nights, mid: n * per.mid * nights, high: n * per.high * nights },
    perTrayNight: per,
    forecastNightsUsed: perNight.length,
  }
}
