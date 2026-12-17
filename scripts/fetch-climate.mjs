// Download hourly ERA5 reanalysis (via the Open-Meteo archive API, CC BY 4.0) for each
// Al Dhafra site and store it compactly in data/era5/<site>.json.gz.
// Run in CI (GitHub Actions): this repo's dev container cannot reach open-meteo.com.
//   node scripts/fetch-climate.mjs            all sites
//   node scripts/fetch-climate.mjs ghayathi   one site
import { mkdirSync, writeFileSync, existsSync } from 'node:fs'
import { gzipSync } from 'node:zlib'

export const CLIMATE_SITES = [
  { id: 'tal-moreeb', lat: 22.98, lon: 53.8 },
  { id: 'liwa-village', lat: 23.12, lon: 53.77 },
  { id: 'madinat-zayed', lat: 23.6571, lon: 53.7034 },
  { id: 'ghayathi', lat: 23.84, lon: 52.81 },
  { id: 'ruwais', lat: 24.0858, lon: 52.7208 },
  { id: 'al-mirfa', lat: 24.12, lon: 53.44 },
  { id: 'sila', lat: 24.05, lon: 51.76 },
  { id: 'marawah', lat: 24.29, lon: 53.3 },
  { id: 'delma', lat: 24.51, lon: 52.31 },
]

const START = '2010-01-01'
const END = '2026-11-30'
const VARS = ['temperature_2m', 'relative_humidity_2m', 'wind_speed_10m', 'cloud_cover']
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function fetchSite(s) {
  const url = 'https://archive-api.open-meteo.com/v1/archive' +
    `?latitude=${s.lat}&longitude=${s.lon}&start_date=${START}&end_date=${END}` +
    `&hourly=${VARS.join(',')}&models=era5&timezone=Asia%2FDubai&wind_speed_unit=kmh`
  for (let attempt = 1; attempt <= 5; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(120_000) })
      if (res.ok) return await res.json()
      console.warn(`${s.id}: HTTP ${res.status}, attempt ${attempt}`)
    } catch (e) {
      console.warn(`${s.id}: ${e.cause?.code ?? e.message}, attempt ${attempt}`)
    }
    await sleep(attempt * 65_000)
  }
  throw new Error(`${s.id}: giving up`)
}

const q = (xs, f) => xs.map((v) => (v === null || v === undefined ? null : Math.round(v * f)))

const only = process.argv[2]
mkdirSync('data/era5', { recursive: true })
let first = true
let failed = 0
for (const s of CLIMATE_SITES) {
  if (only && s.id !== only) continue
  const out = `data/era5/${s.id}.json.gz`
  if (!only && existsSync(out)) { console.log(`${s.id}: exists, skipped`); continue }
  if (!first) await sleep(70_000) // stay well under Open-Meteo's per-minute limit
  first = false
  let j
  try { j = await fetchSite(s) } catch (e) { console.error(e.message); failed++; continue }
  const h = j.hourly
  const body = {
    source: 'ERA5 reanalysis (Copernicus C3S) via Open-Meteo archive API, CC BY 4.0',
    site: s.id, lat: j.latitude, lon: j.longitude, elevation: j.elevation,
    tz: 'Asia/Dubai', start: h.time[0], hours: h.time.length,
    // fixed-point: temp and wind ×10, RH and cloud as whole percent
    temp10: q(h.temperature_2m, 10), rh: q(h.relative_humidity_2m, 1),
    wind10: q(h.wind_speed_10m, 10), cloud: q(h.cloud_cover, 1),
  }
  writeFileSync(out, gzipSync(JSON.stringify(body)))
  console.log(`${s.id}: ${h.time.length} hours, grid ${j.latitude},${j.longitude}`)
}
if (failed) { console.error(`${failed} site(s) failed`); process.exitCode = 1 }
