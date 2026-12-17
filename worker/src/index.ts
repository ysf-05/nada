/**
 * Thamad tray API: a Cloudflare Worker with a D1 database (both free tier).
 *
 *   POST /api/ingest     {device_id, ts, grams, rh, temp_c} or an array   (X-Thamad-Key)
 *   POST /api/devices    {id, name, lat, lon, site_id?, gel_g?, area_m2?}   (X-Thamad-Key)
 *   GET  /api/devices
 *   GET  /api/readings?device_id=…&from=ISO&to=ISO
 *   GET  /api/summary    per tray: nightly measured capture, stored forecasts, totals
 *
 * A cron at 16:00 Gulf time stores each tray's forecast for the coming night,
 * so forecast-versus-measured compares against what was predicted beforehand.
 */
import { forecastNight, nightlyYields, nightOf, parseLocalTimes, type Reading } from '../../model'

interface D1Result<T> { results: T[] }
interface D1Stmt { bind(...v: unknown[]): D1Stmt; all<T>(): Promise<D1Result<T>>; run(): Promise<unknown>; first<T>(): Promise<T | null> }
interface D1 { prepare(q: string): D1Stmt; batch(s: D1Stmt[]): Promise<unknown> }
interface Env { DB: D1; INGEST_KEY: string }

interface Device { id: string; name: string; site_id: string | null; lat: number; lon: number; gel_g: number; area_m2: number }

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET, POST, OPTIONS',
  'access-control-allow-headers': 'content-type, x-thamad-key',
}
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', ...CORS } })
const fail = (status: number, error: string) => json({ error }, status)

const finite = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x)
const ID = /^[A-Za-z0-9_-]{1,40}$/

export function validateReading(x: unknown): Reading | string {
  if (!x || typeof x !== 'object') return 'reading must be an object'
  const r = x as Record<string, unknown>
  if (typeof r.device_id !== 'string' || !ID.test(r.device_id)) return 'device_id must be 1–40 letters, digits, _ or -'
  const ts = typeof r.ts === 'number' ? new Date(r.ts < 1e12 ? r.ts * 1000 : r.ts) : new Date(String(r.ts))
  if (!Number.isFinite(+ts)) return 'ts must be ISO 8601 or epoch seconds/ms'
  if (!finite(r.grams)) return 'grams must be a number'
  if (r.rh !== undefined && !(finite(r.rh) && r.rh >= 0 && r.rh <= 100)) return 'rh must be 0–100'
  if (r.temp_c !== undefined && !finite(r.temp_c)) return 'temp_c must be a number'
  return { device_id: r.device_id, ts: ts.toISOString(), grams: r.grams, rh: (r.rh as number) ?? NaN, temp_c: (r.temp_c as number) ?? NaN }
}

async function ingest(req: Request, env: Env) {
  const body = await req.json().catch(() => null)
  const items = Array.isArray(body) ? body : [body]
  if (items.length === 0 || items.length > 500) return fail(400, 'send 1–500 readings')
  const rows: Reading[] = []
  for (const it of items) {
    const v = validateReading(it)
    if (typeof v === 'string') return fail(400, v)
    rows.push(v)
  }
  const ids = [...new Set(rows.map((r) => r.device_id))]
  for (const id of ids) {
    if (!(await env.DB.prepare('SELECT id FROM devices WHERE id = ?').bind(id).first())) return fail(404, `unknown device ${id}; register it at /api/devices first`)
  }
  await env.DB.batch(rows.map((r) =>
    env.DB.prepare('INSERT OR REPLACE INTO readings (device_id, ts, grams, rh, temp_c) VALUES (?, ?, ?, ?, ?)')
      .bind(r.device_id, r.ts, r.grams, Number.isFinite(r.rh) ? r.rh : null, Number.isFinite(r.temp_c) ? r.temp_c : null)))
  return json({ ok: true, stored: rows.length })
}

async function registerDevice(req: Request, env: Env) {
  const d = (await req.json().catch(() => null)) as Partial<Device> | null
  if (!d || typeof d.id !== 'string' || !ID.test(d.id)) return fail(400, 'id must be 1–40 letters, digits, _ or -')
  if (typeof d.name !== 'string' || !d.name.trim()) return fail(400, 'name is required')
  if (!finite(d.lat) || !finite(d.lon)) return fail(400, 'lat and lon are required')
  await env.DB.prepare(
    `INSERT INTO devices (id, name, site_id, lat, lon, gel_g, area_m2) VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET name=excluded.name, site_id=excluded.site_id, lat=excluded.lat, lon=excluded.lon, gel_g=excluded.gel_g, area_m2=excluded.area_m2`,
  ).bind(d.id, d.name.trim().slice(0, 80), d.site_id ?? null, d.lat, d.lon, finite(d.gel_g) ? d.gel_g : 100, finite(d.area_m2) ? d.area_m2 : 0.04).run()
  return json({ ok: true })
}

async function devices(env: Env) {
  return (await env.DB.prepare('SELECT id, name, site_id, lat, lon, gel_g, area_m2 FROM devices ORDER BY name').all<Device>()).results
}

async function summary(env: Env) {
  const devs = await devices(env)
  const out = []
  for (const d of devs) {
    const readings = (await env.DB.prepare('SELECT device_id, ts, grams, rh, temp_c FROM readings WHERE device_id = ? ORDER BY ts').bind(d.id).all<Reading>()).results
    const forecasts = (await env.DB.prepare('SELECT night, grams_low, grams_mid, grams_high FROM forecasts WHERE device_id = ? ORDER BY night').bind(d.id).all<{ night: string; grams_low: number; grams_mid: number; grams_high: number }>()).results
    const nights = nightlyYields(readings).map((y) => ({ ...y, forecast: forecasts.find((f) => f.night === y.night) ?? null }))
    const last = readings.at(-1) ?? null
    out.push({ device: d, nights, forecasts, last })
  }
  return out
}

/** Store tonight's forecast for every tray (cron). */
async function storeForecasts(env: Env, now = new Date()) {
  for (const d of await devices(env)) {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${d.lat}&longitude=${d.lon}` +
      '&hourly=temperature_2m,relative_humidity_2m,dew_point_2m,wind_speed_10m,cloud_cover&timezone=Asia%2FDubai&past_days=1&forecast_days=3'
    const res = await fetch(url)
    if (!res.ok) continue
    const om = (await res.json()) as { utc_offset_seconds: number; hourly: Record<string, (number | null)[]> & { time: string[] } }
    const h = om.hourly
    const f = forecastNight(
      { time: parseLocalTimes(h.time, om.utc_offset_seconds), temp: h.temperature_2m, rh: h.relative_humidity_2m, dew: h.dew_point_2m, wind: h.wind_speed_10m, cloud: h.cloud_cover },
      d, now, { dryGelGrams: d.gel_g, areaM2: d.area_m2 },
    )
    const night = nightOf(f.uncover)
    if (!night) continue
    await env.DB.prepare('INSERT OR REPLACE INTO forecasts (device_id, night, grams_low, grams_mid, grams_high) VALUES (?, ?, ?, ?, ?)')
      .bind(d.id, night, f.grams.low, f.grams.mid, f.grams.high).run()
  }
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS })
    const url = new URL(req.url)
    try {
      if (req.method === 'POST' && (url.pathname === '/api/ingest' || url.pathname === '/api/devices')) {
        if (!env.INGEST_KEY || req.headers.get('x-thamad-key') !== env.INGEST_KEY) return fail(401, 'missing or wrong X-Thamad-Key')
        return url.pathname === '/api/ingest' ? await ingest(req, env) : await registerDevice(req, env)
      }
      if (req.method === 'GET' && url.pathname === '/api/devices') return json(await devices(env))
      if (req.method === 'GET' && url.pathname === '/api/readings') {
        const id = url.searchParams.get('device_id') ?? ''
        if (!ID.test(id)) return fail(400, 'device_id is required')
        const from = url.searchParams.get('from') ?? '1970-01-01'
        const to = url.searchParams.get('to') ?? '9999-12-31'
        return json((await env.DB.prepare('SELECT device_id, ts, grams, rh, temp_c FROM readings WHERE device_id = ? AND ts >= ? AND ts <= ? ORDER BY ts LIMIT 5000').bind(id, from, to).all()).results)
      }
      if (req.method === 'GET' && url.pathname === '/api/summary') return json(await summary(env))
      return fail(404, 'not found')
    } catch (e) {
      return fail(500, e instanceof Error ? e.message : 'server error')
    }
  },
  async scheduled(_evt: unknown, env: Env) {
    await storeForecasts(env)
  },
}
