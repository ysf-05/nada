import type { NetRow } from './simNetwork'

const cell = (v: unknown) => {
  const s = v === null || v === undefined ? '' : String(v)
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

/** One row per tray per night. Provenance is explicit on every row. */
export function networkCsv(rows: NetRow[]): string {
  const head = ['provenance', 'device_id', 'name', 'site_id', 'lat', 'lon', 'night', 'captured_g', 'captured_provenance',
    'forecast_low_g', 'forecast_mid_g', 'forecast_high_g', 'forecast_provenance', 'error_g', 'error_pct']
  const lines = [head.join(',')]
  for (const r of rows) for (const n of r.nights) {
    const err = n.forecast ? n.forecast.mid - n.captured : null
    lines.push([
      r.provenance, r.id, r.name, r.siteId, r.lat, r.lon, n.night, n.captured.toFixed(1), r.provenance,
      n.forecast?.low.toFixed(1), n.forecast?.mid.toFixed(1), n.forecast?.high.toFixed(1), n.forecast ? 'modelled' : '',
      err?.toFixed(1), err !== null && n.captured > 0 ? ((err / n.captured) * 100).toFixed(1) : '',
    ].map(cell).join(','))
  }
  return lines.join('\n') + '\n'
}
