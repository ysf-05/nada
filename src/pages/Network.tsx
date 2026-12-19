import { useEffect, useMemo, useRef, useState } from 'react'
import type * as MapLibre from 'maplibre-gl'
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'
import 'maplibre-gl/dist/maplibre-gl.css'
import { motion, AnimatePresence } from 'framer-motion'
import { Compass, Download, Droplets, Info, LocateFixed, Target, TrendingUp } from 'lucide-react'
import { useI18n } from '@/i18n/I18n'
import { SITES } from '@/lib/sites'
import { API_BASE, fetchSummary, usePolling, type TraySummary } from '@/lib/api'
import { simulatedNetwork, type NetRow } from '@/lib/simNetwork'
import { networkCsv } from '@/lib/csv'
import { downloadText } from '@/lib/reminders'
import { Badge, Flag, PageHead, Panel, Skel, btn, useFmt } from '@/components/thamad/bits'
import { Switch } from '@/components/ui/switch'
import { useSky, type Phase } from '@/components/sky/Sky'
import { cn } from '@/lib/utils'

const OPENFREEMAP_LIGHT = 'https://tiles.openfreemap.org/styles/positron'

// MapLibre is most of this page's code. It loads in its own chunk, starting as soon as this
// page's chunk runs, so the tables and the map preview render without waiting for it.
// The map style is requested at the same moment so it is cached when the map asks for it.
let maplibreChunk: Promise<typeof MapLibre> | null = null
function loadMapLibre() {
  maplibreChunk ??= import('maplibre-gl').then((m) => {
    const lib = ((m as { default?: typeof MapLibre }).default ?? m) as typeof MapLibre
    lib.setWorkerUrl(new URL(maplibreWorkerUrl, location.href).href)
    return lib
  })
  return maplibreChunk
}
if (typeof window !== 'undefined') {
  loadMapLibre().catch(() => { maplibreChunk = null })
  fetch(OPENFREEMAP_LIGHT, { mode: 'cors', credentials: 'omit' }).catch(() => undefined)
}
const AL_DHAFRA_BOUNDS: [[number, number], [number, number]] = [[51.55, 22.8], [54.15, 24.45]]
const AL_DHAFRA_MAX_BOUNDS: [[number, number], [number, number]] = [[50.6, 22.1], [55.4, 25.1]]

let rtlRequested = false

type MapMetric = 'yield' | 'accuracy' | 'total'

const SKY_MAP_THEME: Record<
  Phase,
  {
    style: string
    filter: string
    vignette: string
    isLight: boolean
    accent: string
    simColor: string
    measuredColor: string
    accuracyColor: string
    metricText: string
    selectedPillBg: string
    selectedPillText: string
    selectedDot: string
    selectedRing: string
    idlePillBg: string
    hoverPillBg: string
  }
> = {
  sunset: {
    // Connects to Sunset ThamadLogo: burnt amber-orange, golden sand, dusk plum
    style: OPENFREEMAP_LIGHT,
    filter: 'sepia(0.58) hue-rotate(-24deg) saturate(1.22) brightness(0.76) contrast(1.06)',
    vignette: 'radial-gradient(ellipse at 65% 38%, hsl(26 78% 48% / 0.14) 0%, hsl(258 38% 14% / 0.62) 100%)',
    isLight: true,
    accent: 'hsl(30 94% 68%)',
    simColor: 'hsl(282 70% 78%)',
    measuredColor: 'hsl(172 60% 66%)',
    accuracyColor: 'hsl(34 94% 74%)',
    metricText: 'hsl(34 92% 76%)',
    selectedPillBg: 'hsl(34 88% 78%)',
    selectedPillText: 'hsl(258 45% 12%)',
    selectedDot: 'hsl(20 82% 44%)',
    selectedRing: 'hsl(34 92% 84% / 0.72)',
    idlePillBg: 'hsl(256 38% 13% / 0.84)',
    hoverPillBg: 'hsl(256 38% 18% / 0.92)',
  },
  night: {
    // Connects to Night ThamadLogo: moonlit cyan-teal, ice dew, twilight periwinkle
    style: OPENFREEMAP_LIGHT,
    filter: 'invert(0.92) hue-rotate(198deg) saturate(1.42) brightness(0.84) contrast(1.05)',
    vignette: 'radial-gradient(ellipse at 50% 42%, hsl(236 55% 44% / 0.14) 0%, hsl(254 48% 11% / 0.64) 100%)',
    isLight: false,
    accent: 'hsl(178 76% 68%)',
    simColor: 'hsl(252 78% 78%)',
    measuredColor: 'hsl(186 78% 72%)',
    accuracyColor: 'hsl(180 78% 74%)',
    metricText: 'hsl(184 78% 78%)',
    selectedPillBg: 'hsl(184 72% 84%)',
    selectedPillText: 'hsl(232 52% 11%)',
    selectedDot: 'hsl(188 78% 32%)',
    selectedRing: 'hsl(180 76% 74% / 0.78)',
    idlePillBg: 'hsl(234 44% 11% / 0.86)',
    hoverPillBg: 'hsl(234 42% 16% / 0.94)',
  },
  sunrise: {
    // Connects to Sunrise ThamadLogo: soft dawn peach-apricot, warm blush-gold, morning sky-blue
    style: OPENFREEMAP_LIGHT,
    filter: 'sepia(0.26) hue-rotate(-18deg) saturate(0.95) brightness(0.86) contrast(1.05)',
    vignette: 'radial-gradient(ellipse at 50% 45%, transparent 48%, hsl(255 32% 16% / 0.48) 100%)',
    isLight: true,
    accent: 'hsl(22 88% 72%)',
    simColor: 'hsl(28 82% 75%)',
    measuredColor: 'hsl(172 54% 66%)',
    accuracyColor: 'hsl(28 90% 76%)',
    metricText: 'hsl(24 88% 78%)',
    selectedPillBg: 'hsl(26 88% 86%)',
    selectedPillText: 'hsl(276 38% 15%)',
    selectedDot: 'hsl(16 74% 48%)',
    selectedRing: 'hsl(24 88% 80% / 0.75)',
    idlePillBg: 'hsl(274 30% 15% / 0.84)',
    hoverPillBg: 'hsl(274 30% 21% / 0.92)',
  },
  day: {
    // Connects to Day ThamadLogo: oasis turquoise-azure & desert sun-gold
    style: OPENFREEMAP_LIGHT,
    filter: 'sepia(0.32) saturate(0.85) brightness(0.88) contrast(1.04)',
    vignette: 'radial-gradient(ellipse at 50% 45%, transparent 48%, hsl(28 36% 18% / 0.42) 100%)',
    isLight: true,
    accent: 'hsl(192 80% 62%)',
    simColor: 'hsl(38 86% 68%)',
    measuredColor: 'hsl(174 64% 60%)',
    accuracyColor: 'hsl(194 84% 72%)',
    metricText: 'hsl(42 92% 74%)',
    selectedPillBg: 'hsl(42 86% 84%)',
    selectedPillText: 'hsl(216 42% 13%)',
    selectedDot: 'hsl(194 78% 36%)',
    selectedRing: 'hsl(192 80% 68% / 0.75)',
    idlePillBg: 'hsl(216 32% 14% / 0.84)',
    hoverPillBg: 'hsl(216 32% 20% / 0.92)',
  },
}

const toRows = (s: TraySummary[]): NetRow[] => s.map((x) => ({
  provenance: 'measured', id: x.device.id, name: x.device.name, siteId: x.device.site_id, lat: x.device.lat, lon: x.device.lon,
  nights: x.nights.map((n) => ({ night: n.night, captured: n.captured, forecast: n.forecast ? { low: n.forecast.grams_low, mid: n.forecast.grams_mid, high: n.forecast.grams_high } : null })),
}))

function kpis(rows: NetRow[]) {
  const nights = rows.flatMap((r) => r.nights)
  const total = nights.reduce((a, n) => a + n.captured, 0)
  const errs = nights.filter((n) => n.forecast).map((n) => Math.abs(n.forecast!.mid - n.captured))
  return { total, n: nights.length, err: errs.length ? errs.reduce((a, b) => a + b, 0) / errs.length : NaN }
}

function rowStats(r: NetRow) {
  const last = r.nights[r.nights.length - 1]
  const totalG = r.nights.reduce((a, n) => a + n.captured, 0)
  const accuracy =
    last?.forecast && last.captured > 0
      ? Math.max(0, Math.min(100, 100 - (Math.abs(last.forecast.mid - last.captured) / last.captured) * 100))
      : null
  const zoneKey =
    r.lat >= 23.95 ? 'network.zone.coast'
    : r.lat <= 23.25 ? 'network.zone.oasis'
    : 'network.zone.inland'
  return { last, totalG, totalL: totalG / 1000, accuracy, zoneKey: zoneKey as 'network.zone.coast' | 'network.zone.oasis' | 'network.zone.inland' }
}

export default function Network() {
  const { t } = useI18n()
  const summary = usePolling(API_BASE ? (s) => fetchSummary(s) : null, 120000, [])
  const measured = useMemo(() => (summary.status === 'ok' ? toRows(summary.data) : []), [summary])
  const [showSim, setShowSim] = useState(true)
  const [sim, setSim] = useState<{ status: 'idle' | 'loading' | 'error' | 'ok'; rows: NetRow[] }>({ status: 'idle', rows: [] })
  const [selectedId, setSelectedId] = useState<string | null>(null)

  useEffect(() => {
    if (!showSim || sim.status === 'ok' || sim.status === 'loading') return
    const ctl = new AbortController()
    setSim({ status: 'loading', rows: [] })
    simulatedNetwork(ctl.signal).then((rows) => setSim({ status: 'ok', rows })).catch(() => { if (!ctl.signal.aborted) setSim({ status: 'error', rows: [] }) })
    return () => ctl.abort()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showSim])

  const simRows = showSim ? sim.rows : []
  const hasMeasured = measured.length > 0

  return (
    <div>
      <PageHead eyebrow={t('network.eyebrow')} title={t('network.title')} />
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        {!hasMeasured && showSim ? (
          <div className="veil-soft inline-flex flex-wrap items-center gap-2.5 rounded-full px-4 py-2 text-xs text-[hsl(38_35%_90%/.82)]">
            <Badge kind="simulated" />
            <span>{t('network.demoBanner')}</span>
          </div>
        ) : <div />}
        {hasMeasured && (
          <label className="veil-soft flex items-center gap-3 rounded-full px-4 py-2 text-sm cursor-pointer">
            <Switch checked={showSim} onCheckedChange={setShowSim} data-testid="switch-sim" />
            {t('network.simToggle')} <Badge kind="simulated" />
          </label>
        )}
      </div>

      <Panel className="mb-8 !p-0 overflow-hidden">
        <TrayMap measured={measured} simulated={simRows} selectedId={selectedId} onSelect={setSelectedId} />
      </Panel>

      {hasMeasured ? (
        <>
          <Section title={t('network.measuredHeading')} rows={measured} prov="measured" loading={summary.status === 'loading'} error={summary.status === 'error'} note={t('network.totalNote')} empty={t('network.none')} exportLabel={t('network.export')} file="thamad-measured.csv" selectedId={selectedId} onSelect={setSelectedId} />
          {showSim && (
            <div className="mt-10 border-t border-dashed border-[hsl(330_50%_70%/.3)] pt-10">
              <Section title={t('network.simHeading')} rows={sim.rows} prov="simulated" loading={sim.status === 'loading'} error={sim.status === 'error'} note={t('network.simNote')} empty={t('network.none')} exportLabel={t('network.exportSim')} file="thamad-simulated.csv" selectedId={selectedId} onSelect={setSelectedId} />
            </div>
          )}
        </>
      ) : (
        <Section title={t('network.simHeading')} rows={sim.rows} prov="simulated" loading={sim.status === 'loading'} error={sim.status === 'error'} note={t('network.simNote')} empty={t('network.none')} exportLabel={t('network.exportSim')} file="thamad-simulated.csv" selectedId={selectedId} onSelect={setSelectedId} />
      )}
    </div>
  )
}

function Section({ title, rows, prov, loading, error, note, empty, exportLabel, file, selectedId, onSelect }: {
  title: string; rows: NetRow[]; prov: 'measured' | 'simulated'; loading: boolean; error: boolean; note: string; empty: string; exportLabel: string; file: string; selectedId: string | null; onSelect: (id: string) => void
}) {
  const { t, lang } = useI18n()
  const f = useFmt()
  const k = kpis(rows)
  return (
    <section data-testid={`section-${prov}`}>
      <div className="text-sky mb-4 flex flex-wrap items-end justify-between gap-3">
        <h2 className="font-display text-4xl font-medium text-[hsl(38_55%_97%)]">{title}</h2>
        <button className={btn.ghost} disabled={rows.length === 0} onClick={() => downloadText(file, networkCsv(rows), 'text/csv')} data-testid={`button-export-${prov}`}><Download className="h-4 w-4" />{exportLabel}</button>
      </div>
      <p className="text-sky mb-5 max-w-2xl text-xs font-medium text-[hsl(38_42%_92%/.9)]">{note}</p>
      {error && <Flag>{t('network.error')}</Flag>}
      {loading ? <div className="grid gap-4 md:grid-cols-3"><Skel className="h-28" /><Skel className="h-28" /><Skel className="h-28" /></div> : rows.length === 0 ? (
        <Panel className="text-sm opacity-70">{empty}</Panel>
      ) : (
        <>
          <div className="mb-6 grid gap-4 md:grid-cols-3">
            {[{ l: t('network.allTotal'), v: f.n(k.total, 0), u: t('unit.g'), p: prov }, { l: t('network.nights'), v: f.n(k.n), u: '', p: prov }, { l: t('network.meanError'), v: f.n(k.err, 1), u: t('unit.g'), p: 'modelled' as const }].map((m, i) => (
              <Panel key={i} delay={i * 0.05}>
                <div className="mb-2 flex items-center gap-2 text-xs opacity-75">{m.l} <Badge kind={m.p} /></div>
                <div className="num font-display text-5xl" data-testid={`kpi-${prov}-${i}`}>{m.v}<span className="ms-1 font-sans text-sm opacity-60">{m.u}</span></div>
              </Panel>
            ))}
          </div>
          <Panel className="overflow-x-auto">
            <table className="num w-full min-w-[560px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-[hsl(38_40%_90%/.12)] text-[11px] text-[hsl(38_35%_88%/.78)]">
                  <th className="pb-3 pe-4 text-start font-medium align-bottom">{t('network.col.tray')}</th>
                  <th className="pb-3 pe-4 text-start font-medium align-bottom">{t('network.col.site')}</th>
                  <th className="pb-3 px-3 text-center font-medium align-bottom">
                    <div className="inline-flex flex-col items-center gap-1.5">
                      <Badge kind={prov} />
                      <span>{t('network.col.lastNight')}</span>
                    </div>
                  </th>
                  <th className="pb-3 px-3 text-center font-medium align-bottom">
                    <div className="inline-flex flex-col items-center gap-1.5">
                      <Badge kind="modelled" />
                      <span>{t('network.col.fvm')}</span>
                    </div>
                  </th>
                  <th className="pb-3 ps-3 text-center font-medium align-bottom">{t('network.col.total')}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const last = r.nights[r.nights.length - 1]
                  const total = r.nights.reduce((a, n) => a + n.captured, 0)
                  const isSel = selectedId === r.id
                  return (
                    <tr
                      key={r.id}
                      onClick={() => { onSelect(r.id); window.scrollTo({ top: 120, behavior: 'smooth' }) }}
                      className={cn('cursor-pointer border-b border-[hsl(38_40%_90%/.08)] last:border-b-0 transition-colors hover:bg-[hsl(38_40%_90%/.06)]', isSel && 'bg-[hsl(38_40%_90%/.1)]')}
                      data-testid={`row-tray-${r.id}`}
                    >
                      <td className="py-3 pe-4 font-medium whitespace-nowrap">{r.name}</td>
                      <td className="py-3 pe-4 opacity-75 whitespace-nowrap">{r.siteId ? (SITES.find((s) => s.id === r.siteId)?.name[lang] ?? r.siteId) : '—'}</td>
                      <td className="py-3 px-3 text-center whitespace-nowrap">{last ? `${f.n(last.captured, 1)} ${t('unit.g')}` : '—'}</td>
                      <td className="py-3 px-3 text-center opacity-80 whitespace-nowrap">{last?.forecast ? `${f.n(last.forecast.mid, 1)} / ${f.n(last.captured, 1)} ${t('unit.g')}` : '—'}</td>
                      <td className="py-3 ps-3 text-center whitespace-nowrap">{f.n(total, 0)} {t('unit.g')}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </Panel>
        </>
      )}
    </section>
  )
}

function hasWebGL() {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}

function mapPadding(width: number, rtl: boolean) {
  const start = width < 700 ? 24 : 40
  const end = width < 700 ? 24 : 290
  return { top: 68, bottom: 72, left: rtl ? end : start, right: rtl ? start : end }
}

function TrayMap({ measured, simulated, selectedId, onSelect }: {
  measured: NetRow[]; simulated: NetRow[]; selectedId: string | null; onSelect: (id: string | null) => void
}) {
  const { t, lang } = useI18n()
  const f = useFmt()
  const { phase } = useSky()
  const theme = SKY_MAP_THEME[phase]
  const el = useRef<HTMLDivElement>(null)
  const map = useRef<MapLibre.Map | null>(null)
  const markers = useRef(new Map<string, MapLibre.Marker>())
  const [lib, setLib] = useState<typeof MapLibre | null>(null)
  const loadedStyle = useRef<string | null>(null)
  const [failed, setFailed] = useState(() => !hasWebGL())
  const [ready, setReady] = useState(false)
  const [metric, setMetric] = useState<MapMetric>('yield')
  const [hoveredId, setHoveredId] = useState<string | null>(null)
  const [zoomedIn, setZoomedIn] = useState(false)
  const [showCredit, setShowCredit] = useState(false)
  const onSelectRef = useRef(onSelect)
  useEffect(() => { onSelectRef.current = onSelect }, [onSelect])

  const all = useMemo(() => [...measured, ...simulated], [measured, simulated])
  const active = useMemo(() => all.find((r) => r.id === selectedId) ?? all[0] ?? null, [all, selectedId])

  // Initialize MapLibre strictly bounded to Al Dhafra
  useEffect(() => {
    if (failed) return
    let live = true
    loadMapLibre().then((l) => { if (live) setLib(() => l) }, () => { if (live) setFailed(true) })
    return () => { live = false }
  }, [failed])

  useEffect(() => {
    const maplibregl = lib
    if (failed || !el.current || !maplibregl) return
    if (!rtlRequested) {
      rtlRequested = true
      maplibregl.setRTLTextPlugin('https://unpkg.com/@mapbox/mapbox-gl-rtl-text@0.3.0/dist/mapbox-gl-rtl-text.js', true).catch(() => {})
    }
    let m: MapLibre.Map
    try {
      m = new maplibregl.Map({
        container: el.current,
        style: theme.style,
        bounds: AL_DHAFRA_BOUNDS,
        fitBoundsOptions: { padding: mapPadding(el.current?.clientWidth ?? 0, lang==='ar') },
        maxBounds: AL_DHAFRA_MAX_BOUNDS,
        minZoom: 5,
        maxZoom: 11.8,
        attributionControl: false,
      })
      loadedStyle.current = theme.style
    } catch { setFailed(true); return }
    const timer = setTimeout(() => { if (!m.isStyleLoaded()) setFailed(true) }, 6000)
    m.on('error', () => { if (!m.isStyleLoaded()) setFailed(true) })
    m.on('load', () => { clearTimeout(timer); setReady(true) })
    m.on('zoomend', () => setZoomedIn(m.getZoom() >= 8.3))
    map.current = m
    const placed = markers.current
    return () => { clearTimeout(timer); placed.forEach((x) => x.remove()); placed.clear(); m.remove(); map.current = null; loadedStyle.current = null }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [failed, lib])

  // Switch between light & dark vector base styles when sky phase changes between day/sunrise and sunset/night
  useEffect(() => {
    const m = map.current
    if (!m || failed) return
    if (loadedStyle.current !== theme.style) {
      loadedStyle.current = theme.style
      m.setStyle(theme.style)
    }
  }, [theme.style, failed, lib])

  // Fly camera smoothly when user selects a tray
  useEffect(() => {
    const m = map.current
    if (!m || failed || !selectedId) return
    const target = all.find((r) => r.id === selectedId)
    if (!target) return
    m.flyTo({ center: [target.lon + (el.current && el.current.clientWidth >= 700 ? (lang === 'ar' ? -0.12 : 0.12) : 0), target.lat], zoom: 9.2, duration: 800, essential: false })
  }, [selectedId, all, failed, lib, lang])

  const resetView = () => {
    onSelect(null)
    map.current?.fitBounds(AL_DHAFRA_BOUNDS, { padding: mapPadding(el.current?.clientWidth ?? 0, lang==='ar'), duration: 1000 })
  }

  // Render interactive pulsing Al Dhafra tray beacons strictly anchored dead-center on exact GPS coordinates
  useEffect(() => {
    const m = map.current
    if (!m || failed || !lib) return

    const maxYield = Math.max(...all.map((r) => rowStats(r).last?.captured ?? 0), 1)
    const maxTotal = Math.max(...all.map((r) => rowStats(r).totalG), 1)

    // Markers are kept between renders and only their contents change, so hovering a beacon
    // no longer tears down and rebuilds every marker on the map.
    const placed = markers.current
    const keep = new Set(all.map((r) => r.id))
    placed.forEach((mk, id) => { if (!keep.has(id)) { mk.remove(); placed.delete(id) } })

    all.forEach((r) => {
      const st = rowStats(r)
      const sim = r.provenance === 'simulated'
      const isSel = selectedId === r.id
      const isHov = hoveredId === r.id
      const showPill = isSel || isHov || zoomedIn
      const siteLabel = (SITES.find((s) => s.id === r.siteId)?.name[lang] ?? r.name)
        .replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')

      const ratio =
        metric === 'yield' ? (st.last?.captured ?? 0) / maxYield
        : metric === 'accuracy' ? (st.accuracy ?? 50) / 100
        : st.totalG / maxTotal
      const haloSize = Math.round(26 + ratio * 22)
      const valText =
        metric === 'yield' ? (st.last ? `${f.n(st.last.captured, 0)} ${t('unit.g')}` : '—')
        : metric === 'accuracy' ? (st.accuracy !== null ? `${f.n(st.accuracy, 0)}%` : '—')
        : `${f.n(st.totalL, 2)} ${t('unit.L')}`

      const color = isSel || isHov ? theme.accent : sim ? theme.simColor : theme.measuredColor
      // Outer container lets MapLibre own position:absolute & transform cleanly — zero coordinate drift!
      let mk = placed.get(r.id)
      if (!mk) {
        const fresh = document.createElement('div')
        fresh.style.cursor = 'pointer'
        fresh.setAttribute('data-testid', `marker-${r.id}`)
        fresh.addEventListener('mouseenter', () => setHoveredId(r.id))
        fresh.addEventListener('mouseleave', () => setHoveredId((prev) => (prev === r.id ? null : prev)))
        fresh.addEventListener('click', (e) => {
          e.stopPropagation()
          onSelectRef.current(r.id)
        })
        mk = new lib.Marker({ element: fresh, anchor: 'center' }).setLngLat([r.lon, r.lat]).addTo(m)
        placed.set(r.id, mk)
      } else {
        mk.setLngLat([r.lon, r.lat])
      }
      const elMarker = mk.getElement()
      elMarker.style.zIndex = isSel || isHov ? '10' : '1'

      const html = `
        <div style="position:relative;display:flex;align-items:center;justify-content:center;width:${haloSize}px;height:${haloSize}px;">
          <span style="position:absolute;inset:0;border-radius:9999px;background:${color};opacity:${isSel || isHov ? 0.34 : 0.16};transition:all .25s;"></span>
          <span style="position:relative;width:${isSel || isHov ? 15 : 12}px;height:${isSel || isHov ? 15 : 12}px;border-radius:9999px;border:2px ${sim ? 'dashed' : 'solid'} ${color};background:hsl(232 45% 10% / .9);box-shadow:0 0 ${isSel || isHov ? 22 : 12}px ${color};transition:all .25s;"></span>
          <span style="pointer-events:none;position:absolute;bottom:calc(100% + 4px);left:50%;transform:translateX(-50%) translateY(${showPill ? '0px' : '4px'});opacity:${showPill ? 1 : 0};transition:opacity .2s,transform .2s;display:flex;align-items:baseline;gap:6px;white-space:nowrap;padding:4px 10px;border-radius:9999px;font-size:11px;font-weight:500;background:hsl(232 44% 10% / 0.92);color:hsl(38 45% 95%);border:1px solid ${isSel || isHov ? color : 'hsl(38 40% 90% / .2)'};backdrop-filter:blur(10px);box-shadow:0 10px 24px -8px rgba(0,0,0,.65);">
            <span>${siteLabel}</span>
            <span style="font-variant-numeric:lining-nums tabular-nums;color:${color};font-weight:600;">${valText}</span>
          </span>
        </div>
      `
      if (elMarker.dataset.html !== html) { elMarker.innerHTML = html; elMarker.dataset.html = html }
    })
  }, [all, selectedId, hoveredId, zoomedIn, ready, failed, lib, metric, lang, theme.accent, theme.simColor, theme.measuredColor, t, f])

  const proj = (lon: number, lat: number) => ({
    x: ((lon - 51.45) / (54.25 - 51.45)) * 100,
    y: ((24.5 - lat) / (24.5 - 22.75)) * 100,
  })

  const activeStats = active ? rowStats(active) : null

  return (
    <div className="relative h-[480px] md:h-[560px] bg-[hsl(232_42%_10%)] overflow-hidden" aria-label={t('network.mapLabel')}>
      {/* Sky-matched MapLibre GL canvas */}
      {!failed && (
        <div
          ref={el}
          className={cn('absolute inset-0 transition-opacity duration-500', ready ? 'opacity-100' : 'opacity-0 pointer-events-none')}
          style={{ filter: theme.filter }}
          data-testid="map"
        />
      )}

      {/* Interactive Al Dhafra SVG fallback while loading or when WebGL is unavailable */}
      {(failed || !ready) && (
        <div className="absolute inset-0 overflow-hidden" data-testid={failed ? 'map' : 'map-preview'}>
          <svg viewBox="0 0 1000 560" preserveAspectRatio="xMidYMid slice" className="h-full w-full">
            <defs>
              <linearGradient id="gulf" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={theme.isLight ? 'hsl(208 32% 28%)' : 'hsl(214 50% 15%)'} />
                <stop offset="100%" stopColor={theme.isLight ? 'hsl(214 34% 20%)' : 'hsl(222 45% 10%)'} />
              </linearGradient>
              <linearGradient id="dunes" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={theme.isLight ? 'hsl(30 24% 24%)' : 'hsl(28 24% 14%)'} />
                <stop offset="100%" stopColor="hsl(232 35% 10%)" />
              </linearGradient>
            </defs>
            <rect width="1000" height="560" fill="url(#dunes)" />
            <path d="M0 0 L1000 0 L1000 110 Q860 135 740 165 T470 195 Q300 205 160 185 L0 210 Z" fill="url(#gulf)" stroke="hsl(190 45% 65% / .25)" strokeWidth="1.5" />
            {[140, 280, 420].map((y) => <line key={y} x1="0" y1={y} x2="1000" y2={y} stroke="hsl(38 30% 85% / .06)" strokeDasharray="4 6" />)}
            {[200, 400, 600, 800].map((x) => <line key={x} x1={x} y1="0" x2={x} y2="560" stroke="hsl(38 30% 85% / .06)" strokeDasharray="4 6" />)}
            <path d="M460 415 Q650 375 840 425" fill="none" stroke="hsl(34 55% 65% / .2)" strokeWidth="1.5" />
            <path d="M420 465 Q650 420 890 475" fill="none" stroke="hsl(34 55% 65% / .12)" strokeWidth="1.2" />
            <text x="65" y="75" fill="hsl(195 45% 82% / .42)" fontSize="12" letterSpacing="4">{lang === 'ar' ? 'الخليج العربي' : 'ARABIAN GULF'}</text>
            <text x="585" y="498" fill="hsl(36 55% 80% / .36)" fontSize="12" letterSpacing="4">{lang === 'ar' ? 'واحة ليوا · الظفرة' : 'LIWA · AL DHAFRA'}</text>
          </svg>
          {all.map((r) => {
            const p = proj(r.lon, r.lat)
            const sim = r.provenance === 'simulated'
            const isSel = active?.id === r.id
            const st = rowStats(r)
            const siteLabel = SITES.find((s) => s.id === r.siteId)?.name[lang] ?? r.name
            return (
              <button
                key={r.id}
                type="button"
                onClick={() => onSelect(r.id)}
                data-testid={`marker-${r.id}`}
                style={{ left: `${Math.min(82, Math.max(10, p.x))}%`, top: `${Math.min(80, Math.max(18, p.y))}%` }}
                className="group absolute -translate-x-1/2 -translate-y-1/2 flex items-center gap-2 focus:outline-none"
              >
                <span
                  className={cn('h-4 w-4 rounded-full transition-transform', isSel ? 'scale-125' : 'group-hover:scale-110')}
                  style={{
                    border: `2px ${sim ? 'dashed' : 'solid'} ${isSel ? theme.accent : sim ? theme.simColor : theme.measuredColor}`,
                    background: 'hsl(232 45% 10% / .85)',
                    boxShadow: `0 0 12px ${isSel ? theme.accent : sim ? theme.simColor : theme.measuredColor}`,
                  }}
                />
                <span className="veil-soft whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-medium">
                  {siteLabel} {st.last ? `· ${f.n(st.last.captured, 0)} ${t('unit.g')}` : ''}
                </span>
              </button>
            )
          })}
        </div>
      )}

      {/* Atmospheric vignette harmonizing the map with the active sky */}
      <div className="pointer-events-none absolute inset-0 z-10" style={{ background: theme.vignette }} />

      {/* Top-start controls: Al Dhafra badge + interactive metric lens */}
      <div className="absolute start-3 top-3 z-20 flex flex-wrap items-center gap-2">
        <div className="veil-soft flex items-center gap-1 rounded-full p-1 text-[11px]" role="radiogroup">
          {([
            { id: 'yield', icon: Droplets, label: t('network.mapMetric.yield') },
            { id: 'accuracy', icon: Target, label: t('network.mapMetric.accuracy') },
            { id: 'total', icon: TrendingUp, label: t('network.mapMetric.total') },
          ] as const).map((m) => {
            const on = metric === m.id
            return (
              <button
                key={m.id}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => setMetric(m.id)}
                style={on ? { background: theme.selectedPillBg, color: theme.selectedPillText } : undefined}
                className={cn('flex items-center gap-1.5 rounded-full px-3 py-1.5 transition-colors', on ? 'font-semibold shadow-sm' : 'text-[hsl(38_40%_92%/.84)] hover:text-white')}
              >
                <m.icon className="h-3 w-3" />
                {m.label}
              </button>
            )
          })}
        </div>
        {selectedId && (
          <button
            type="button"
            onClick={resetView}
            className="veil-soft inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-medium hover:bg-[hsl(232_40%_14%/.75)]"
          >
            <Compass className="h-3.5 w-3.5" style={{ color: theme.accent }} />
            {t('network.mapAll')}
          </button>
        )}
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowCredit((v) => !v)}
            aria-label="Map attribution"
            title="Map attribution"
            className={cn(
              'veil-soft inline-flex h-8 w-8 items-center justify-center rounded-full text-[hsl(38_45%_92%/.85)] transition-colors hover:text-white',
              showCredit && 'bg-[hsl(38_50%_92%)] text-[hsl(232_45%_10%)] hover:text-[hsl(232_45%_10%)]'
            )}
          >
            <Info className="h-3.5 w-3.5" />
          </button>
          <AnimatePresence>
            {showCredit && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 4 }}
                transition={{ duration: 0.18 }}
                className="veil absolute start-0 top-10 w-60 rounded-xl p-3 text-[11px] leading-relaxed text-[hsl(38_40%_92%/.9)]"
              >
                Map tiles by{' '}
                <a href="https://openfreemap.org" target="_blank" rel="noreferrer" className="underline hover:text-white">OpenFreeMap</a>{' '}
                © <a href="https://www.openmaptiles.org/" target="_blank" rel="noreferrer" className="underline hover:text-white">OpenMapTiles</a>. Data ©{' '}
                <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" className="underline hover:text-white">OpenStreetMap</a> contributors.
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Top-end Floating Site Telemetry Inspector Card */}
      <AnimatePresence mode="wait">
        {active && activeStats && (
          <motion.div
            key={active.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.25 }}
            className="veil absolute end-3 top-3 z-20 w-[268px] rounded-2xl p-4 hidden min-[760px]:block"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-sm font-semibold leading-tight">{active.name}</div>
                <div className="mt-0.5 text-[11px] opacity-70">
                  {SITES.find((s) => s.id === active.siteId)?.name[lang] ?? active.siteId}
                </div>
              </div>
              <Badge kind={active.provenance} />
            </div>

            <div className="mt-2 flex items-center gap-2 text-[10px] tracking-wide opacity-65">
              <LocateFixed className="h-3 w-3 shrink-0" />
              <span>{t(activeStats.zoneKey)}</span>
              <span className="ms-auto num">{active.lat.toFixed(2)}°N, {active.lon.toFixed(2)}°E</span>
            </div>

            <div className="mt-3.5 grid grid-cols-2 gap-3 border-t border-[hsl(38_40%_90%/.1)] pt-3">
              <div>
                <div className="text-[10px] uppercase tracking-wider opacity-60">{t('network.col.lastNight')}</div>
                <div className="num font-display text-3xl leading-tight">
                  {activeStats.last ? f.n(activeStats.last.captured, 0) : '—'}
                  <span className="ms-1 font-sans text-xs opacity-65">{t('unit.g')}</span>
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-wider opacity-60">{t('network.mapMetric.accuracy')}</div>
                <div className="num font-display text-3xl leading-tight" style={{ color: theme.accuracyColor }}>
                  {activeStats.accuracy !== null ? `${f.n(activeStats.accuracy, 0)}%` : '—'}
                </div>
              </div>
            </div>

            {/* Mini recent-nights sparkline */}
            {active.nights.length > 0 && (
              <div className="mt-3 border-t border-[hsl(38_40%_90%/.1)] pt-3">
                <div className="mb-1.5 flex items-center justify-between text-[10px] opacity-65">
                  <span>{t('network.history')}</span>
                  <span className="num">{f.n(activeStats.totalL, 2)} {t('unit.L')}</span>
                </div>
                <div className="flex h-9 items-end gap-1">
                  {active.nights.slice(-7).map((n, i) => {
                    const mx = Math.max(...active.nights.map((x) => x.captured), 1)
                    return (
                      <div
                        key={i}
                        title={`${n.night}: ${f.n(n.captured, 1)} ${t('unit.g')}`}
                        className="flex-1 rounded-t-sm transition-all"
                        style={{
                          height: `${Math.max(16, (n.captured / mx) * 100)}%`,
                          background: i === active.nights.slice(-7).length - 1 ? theme.accent : 'hsl(38 40% 90% / 0.25)',
                        }}
                      />
                    )
                  })}
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom interactive Al Dhafra Quick-Jump Dock */}
      <div className="absolute inset-x-3 bottom-3 z-20 flex items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none]">
        <button
          type="button"
          onClick={resetView}
          style={
            !selectedId
              ? {
                  background: theme.selectedPillBg,
                  color: theme.selectedPillText,
                  border: `1px solid ${theme.selectedRing}`,
                }
              : {
                  background: theme.idlePillBg,
                  border: '1px solid hsl(38 40% 90% / 0.16)',
                }
          }
          className={cn(
            'inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-[11px] font-medium backdrop-blur-md transition-all',
            !selectedId
              ? 'font-semibold shadow-[0_6px_18px_-6px_rgba(0,0,0,.55)]'
              : 'text-[hsl(38_45%_94%)] hover:text-white'
          )}
        >
          <Compass className="h-3.5 w-3.5" style={!selectedId ? { color: theme.selectedDot } : { color: theme.accent }} />
          <span>{t('network.mapAll')}</span>
        </button>
        {all.map((r) => {
          const on = selectedId === r.id
          const hov = hoveredId === r.id
          const st = rowStats(r)
          const siteLabel = SITES.find((s) => s.id === r.siteId)?.name[lang] ?? r.name
          const metricVal =
            metric === 'yield' ? (st.last ? `${f.n(st.last.captured, 0)} ${t('unit.g')}` : '—')
            : metric === 'accuracy' ? (st.accuracy !== null ? `${f.n(st.accuracy, 0)}%` : '—')
            : `${f.n(st.totalL, 2)} ${t('unit.L')}`
          return (
            <button
              key={r.id}
              type="button"
              onClick={() => onSelect(r.id)}
              onMouseEnter={() => setHoveredId(r.id)}
              onMouseLeave={() => setHoveredId((prev) => (prev === r.id ? null : prev))}
              style={
                on
                  ? {
                      background: theme.selectedPillBg,
                      color: theme.selectedPillText,
                      border: `1px solid ${theme.selectedRing}`,
                    }
                  : {
                      background: hov ? theme.hoverPillBg : theme.idlePillBg,
                      border: `1px solid ${hov ? theme.accent : 'hsl(38 40% 90% / 0.16)'}`,
                    }
              }
              className={cn(
                'inline-flex shrink-0 items-center gap-2 rounded-full px-3.5 py-2 text-[11px] backdrop-blur-md transition-all',
                on
                  ? 'font-semibold shadow-[0_6px_18px_-6px_rgba(0,0,0,.55)]'
                  : hov
                    ? 'text-white -translate-y-0.5'
                    : 'text-[hsl(38_45%_94%)]'
              )}
            >
              <span
                className="h-2 w-2 rounded-full shrink-0"
                style={{
                  background: on ? theme.selectedDot : r.provenance === 'simulated' ? theme.simColor : theme.measuredColor,
                }}
              />
              <span>{siteLabel}</span>
              <span
                className="num font-semibold"
                style={{ color: on ? theme.selectedPillText : theme.metricText, opacity: on ? 0.85 : 1 }}
              >
                {metricVal}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
