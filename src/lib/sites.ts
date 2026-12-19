// Al Dhafra sites. Coordinates are approximate town or landmark centres;
// the forecast grid (Open-Meteo, ~1–11 km) and the ERA5 climate grid (~30 km) are coarser than any error here.
export interface Site {
  id: string
  name: { en: string; ar: string }
  lat: number
  lon: number
  /** which long-term climate record (public/data/yield/<climateId>.json) describes this site */
  climateId?: string
}

export const TIMEZONE = 'Asia/Dubai'

export const SITES: Site[] = [
  { id: 'liwa-village', name: { en: 'Liwa Village', ar: 'قرية ليوا' }, lat: 23.12, lon: 53.77, climateId: 'liwa-village' },
  { id: 'mezairaa', name: { en: "Mezaira'a", ar: 'مزيرعة' }, lat: 23.1436, lon: 53.7881, climateId: 'liwa-village' },
  { id: 'tal-moreeb', name: { en: 'Tal Moreeb', ar: 'تل مرعب' }, lat: 22.98, lon: 53.8, climateId: 'tal-moreeb' },
  { id: 'madinat-zayed', name: { en: 'Madinat Zayed', ar: 'مدينة زايد' }, lat: 23.6571, lon: 53.7034, climateId: 'madinat-zayed' },
  { id: 'ghayathi', name: { en: 'Ghayathi', ar: 'غياثي' }, lat: 23.84, lon: 52.81, climateId: 'ghayathi' },
  { id: 'ruwais', name: { en: 'Ruwais', ar: 'الرويس' }, lat: 24.0858, lon: 52.7208, climateId: 'ruwais' },
  { id: 'al-mirfa', name: { en: 'Al Mirfa', ar: 'المرفأ' }, lat: 24.12, lon: 53.44, climateId: 'al-mirfa' },
  { id: 'sila', name: { en: 'Sila', ar: 'السلع' }, lat: 24.05, lon: 51.76, climateId: 'sila' },
  { id: 'marawah', name: { en: 'Marawah coast', ar: 'ساحل مروح' }, lat: 24.29, lon: 53.3, climateId: 'marawah' },
  { id: 'delma', name: { en: 'Delma Island', ar: 'جزيرة دلما' }, lat: 24.51, lon: 52.31, climateId: 'delma' },
]

export const DEFAULT_SITE_ID = 'liwa-village'

const CLIMATE_IDS = [...new Set(SITES.map((s) => s.climateId!))]

/** The climate record for a site: its own, or the nearest one (for "My location"). */
export function climateFor(site: { lat: number; lon: number; climateId?: string; id?: string }): { id: string; km: number } {
  if (site.climateId) {
    const source = SITES.find(x=>x.id===site.climateId)
    if (source) return { id: source.id, km: haversineKm(site.lat, site.lon, source.lat, source.lon) }
  }
  let best = { id: CLIMATE_IDS[0], km: Infinity }
  for (const id of CLIMATE_IDS) {
    const s = SITES.find((x) => x.climateId === id && x.id === id) ?? SITES.find((x) => x.climateId === id)!
    const km = haversineKm(site.lat, site.lon, s.lat, s.lon)
    if (km < best.km) best = { id, km }
  }
  return best
}

function haversineKm(a: number, b: number, c: number, d: number): number {
  const r = Math.PI / 180, dLat = (c - a) * r, dLon = (d - b) * r
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin(dLon / 2) ** 2
  return 2 * 6371 * Math.asin(Math.sqrt(h))
}
