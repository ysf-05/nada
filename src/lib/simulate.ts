/**
 * Simulated tray data for demos until the hardware exists.
 * Everything produced here is badged Simulated and never enters Measured totals.
 */
import { integrateUptake, type NightForecast, type Reading } from '@/model'

function rng(seed: number) {
  let s = seed >>> 0 || 1
  return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 1e6) / 1e6 }
}
const gauss = (r: () => number) => Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(2 * Math.PI * r())

export interface SimTray { id: string; name: string; seed: number }

/**
 * Simulate one night of load-cell readings every 10 minutes around a forecast.
 * The simulated gel differs from the model (its own τ and scale) so forecast error is non-zero.
 */
export function simulateNight(night: NightForecast, gelGrams: number, seed: number): Reading[] {
  const r = rng(seed)
  const tau = 1.5 + r() * 3 // h
  const k = 0.7 + r() * 0.4
  const tareGrams = 480 + r() * 40 // tray + dry gel on the load cell
  const pts = night.points
  const i0 = Math.max(0, pts.findIndex((p) => +p.time === +night.uncover))
  const i1 = Math.min(pts.length - 1, pts.findIndex((p) => +p.time === +night.close) + 2)
  const hourly = pts.slice(i0, i1 + 1)
  // 10-minute RH by linear interpolation (starting cleanly at uncover and including the closing hour)
  const rh10: number[] = [], t10: Date[] = []
  for (let i = 0; i < hourly.length - 1; i++) {
    for (let m = 0; m < 6; m++) {
      rh10.push(hourly[i].rh + ((hourly[i + 1].rh - hourly[i].rh) * m) / 6 + gauss(r) * 1.2)
      t10.push(new Date(+hourly[i].time + m * 600000))
    }
  }
  if (hourly.length > 0) {
    const lastH = hourly[hourly.length - 1]
    rh10.push(lastH.rh + gauss(r) * 1.2)
    t10.push(new Date(+lastH.time))
  }
  const u = integrateUptake(rh10.map((v) => v / 100), tau, k, 0, 1 / 6)
  return t10.map((t, i) => ({
    device_id: `sim-${seed}`,
    ts: t.toISOString(),
    grams: i === 0 ? tareGrams : tareGrams + Math.max(0, u[i - 1] * gelGrams + gauss(r) * 0.8),
    rh: Math.max(0, Math.min(100, rh10[i])),
    temp_c: hourly[Math.min(hourly.length - 1, Math.floor(i / 6))].temp + gauss(r) * 0.3,
  }))
}

export const SIM_TRAYS: (SimTray & { siteId: string })[] = [
  { id: 'sim-liwa', name: 'Liwa Village A', seed: 11, siteId: 'liwa-village' },
  { id: 'sim-moreeb', name: 'Tal Moreeb camp', seed: 23, siteId: 'tal-moreeb' },
  { id: 'sim-mz', name: 'Madinat Zayed farm', seed: 37, siteId: 'madinat-zayed' },
  { id: 'sim-ruwais', name: 'Ruwais majlis', seed: 41, siteId: 'ruwais' },
  { id: 'sim-marawah', name: 'Marawah coast', seed: 53, siteId: 'marawah' },
]
