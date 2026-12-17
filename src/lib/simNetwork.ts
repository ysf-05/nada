import { atLocal, forecastNight, localParts, nightlyYields, TRAY_DEFAULTS, type NightForecast } from '../../model'
import { SITES } from './sites'
import { fetchForecast } from './weather'
import { simulateNight, SIM_TRAYS } from './simulate'

export interface NetRow {
  provenance: 'measured' | 'simulated'
  id: string
  name: string
  siteId: string | null
  lat: number
  lon: number
  nights: { night: string; captured: number; forecast: { low: number; mid: number; high: number } | null }[]
}

/** A simulated week for each demo tray, built on the real weather of the past seven nights. */
export async function simulatedNetwork(signal?: AbortSignal): Promise<NetRow[]> {
  const rows: NetRow[] = []
  for (const tray of SIM_TRAYS) {
    const site = SITES.find((s) => s.id === tray.siteId)!
    const w = await fetchForecast(site.lat, site.lon, 2, signal, 8)
    const p = localParts(new Date())
    const today = atLocal(p.y, p.mo, p.d, 12).getTime()
    const nights: NetRow['nights'] = []
    for (let d = 7; d >= 1; d--) {
      let f: NightForecast
      try { f = forecastNight(w, site, new Date(today - d * 86400000), TRAY_DEFAULTS) } catch { continue }
      const y = nightlyYields(simulateNight(f, TRAY_DEFAULTS.dryGelGrams, tray.seed * 31 + d))[0]
      if (y) nights.push({ night: y.night, captured: y.captured, forecast: f.grams })
    }
    rows.push({ provenance: 'simulated', id: tray.id, name: tray.name, siteId: site.id, lat: site.lat, lon: site.lon, nights })
  }
  return rows
}
