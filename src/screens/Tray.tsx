import { useEffect, useMemo, useState } from 'react'
import { useI18n } from '../i18n/I18n'
import { useSite } from '../lib/SiteContext'
import { useForecast } from '../lib/weather'
import { saveCalibration, useTrayConfig } from '../lib/trayConfig'
import { API_BASE, fetchReadings, fetchSummary, usePolling } from '../lib/api'
import { simulateNight, SIM_TRAYS } from '../lib/simulate'
import { PageHeader } from '../design/PageHeader'
import { Figure } from '../design/Figure'
import { Badge } from '../design/Badge'
import { UptakeChart } from '../design/UptakeChart'
import { ForecastGate } from '../design/ForecastGate'
import {
  RELEASE_FRACTION, COLLECTION_EFFICIENCY, TZ, atLocal, calibrate, cleanSeries, forecastError, forecastNight,
  localParts, nightlyYields, type NightForecast, type Reading,
} from '../../model'

type Source = { kind: 'none' } | { kind: 'sim' } | { kind: 'device'; id: string }

export default function Tray() {
  const { t, locale } = useI18n()
  const { site } = useSite()
  const [config, setConfig] = useTrayConfig()
  const summary = usePolling(API_BASE ? fetchSummary : null, 60_000, [])
  const devices = summary.status === 'ok' ? summary.data.map((s) => s.device) : []
  const [source, setSource] = useState<Source>({ kind: 'none' })
  useEffect(() => {
    if (source.kind === 'none' && devices.length > 0) setSource({ kind: 'device', id: devices[0].id })
  }, [devices.length]) // eslint-disable-line react-hooks/exhaustive-deps

  const device = source.kind === 'device' ? devices.find((d) => d.id === source.id) : undefined
  const loc = device ?? site
  const tray = device ? { dryGelGrams: device.gel_g, areaM2: device.area_m2 } : config
  const fc = useForecast(loc.lat, loc.lon)

  const hourKey = Math.floor(Date.now() / 3600000)
  const nights = useMemo(() => {
    if (fc.status !== 'ok') return null
    const now = new Date(hourKey * 3600000)
    const p = localParts(now)
    const tonight = (() => { try { return forecastNight(fc.weather, loc, now, tray) } catch { return null } })()
    const lastNoon = new Date(atLocal(p.y, p.mo, p.d, 12).getTime() - (p.h < 6 ? 2 : 1) * 86400000)
    const last = (() => { try { return forecastNight(fc.weather, loc, lastNoon, tray) } catch { return null } })()
    return { tonight, last }
  }, [fc, loc, tray.dryGelGrams, tray.areaM2, hourKey]) // eslint-disable-line react-hooks/exhaustive-deps

  // Measured readings for the device, from the start of last night
  const fromIso = nights?.last ? new Date(+nights.last.uncover - 3 * 3600000).toISOString() : null
  const remote = usePolling(
    device && fromIso ? (s: AbortSignal) => fetchReadings(device.id, fromIso, s) : null, 30_000, [device?.id, fromIso],
  )

  // Simulated readings: last night complete, tonight replayed
  const sim = useMemo(() => {
    if (source.kind !== 'sim' || !nights?.tonight) return null
    return {
      tonight: simulateNight(nights.tonight, tray.dryGelGrams, SIM_TRAYS[0].seed),
      last: nights.last ? simulateNight(nights.last, tray.dryGelGrams, SIM_TRAYS[0].seed + 1) : [],
    }
  }, [source.kind, nights, tray.dryGelGrams])
  const [cursor, setCursor] = useState(0)
  const [replayKey, setReplayKey] = useState(0)
  useEffect(() => {
    if (!sim) return
    setCursor(0)
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce) { setCursor(sim.tonight.length - 1); return }
    const id = setInterval(() => setCursor((c) => { if (c >= sim.tonight.length - 1) { clearInterval(id); return c } return c + 2 }), 667)
    return () => clearInterval(id)
  }, [sim, replayKey])

  const readings: Reading[] =
    source.kind === 'sim' && sim ? [...sim.last, ...sim.tonight.slice(0, cursor + 1)]
    : remote.status === 'ok' ? remote.data : []
  const kind = source.kind === 'sim' ? 'simulated' : 'measured'
  const yields = nightlyYields(readings)
  const current = yields.at(-1)
  const latest = readings.at(-1)

  // Series for the chart: captured grams relative to the current night's baseline
  const series = current
    ? readings.filter((r) => +new Date(r.ts) >= +current.baselineAt).map((r) => ({ time: new Date(r.ts), grams: r.grams - readings.find((x) => +new Date(x.ts) === +current.baselineAt)!.grams }))
    : []
  const capturedNow = series.at(-1)?.grams ?? null
  const chartNight: NightForecast | null | undefined = current && nights?.last && current.night === nightKeyOf(nights.last) ? nights.last : nights?.tonight
  const chartPoints = chartNight ? chartNight.points.filter((p) => +p.time >= +chartNight.uncover - 2 * 3600000 && +p.time <= +chartNight.close + 3600000) : []

  const forecastByNight = new Map<string, number>()
  if (nights?.last) forecastByNight.set(nightKeyOf(nights.last), nights.last.grams.mid)
  if (nights?.tonight) forecastByNight.set(nightKeyOf(nights.tonight), nights.tonight.grams.mid)
  if (device && summary.status === 'ok') {
    for (const f of summary.data.find((s) => s.device.id === device.id)?.forecasts ?? []) forecastByNight.set(f.night, f.grams_mid)
  }
  const replayDone = !!sim && cursor >= sim.tonight.length - 1
  const completeNights = yields.filter((y) =>
    y !== current || (source.kind === 'sim' ? replayDone : Date.now() - +y.baselineAt > 18 * 3600000))

  // Calibration on the current night's curve
  const [cal, setCal] = useState<ReturnType<typeof calibrate> | null>(null)
  const [calSaved, setCalSaved] = useState(false)
  useEffect(() => { setCal(null); setCalSaved(false) }, [source])
  const runCal = () => {
    if (!current) return
    const nightReadings = readings.filter((r) => +new Date(r.ts) >= +current.baselineAt)
    setCal(calibrate(cleanSeries(nightReadings.map((r) => ({ ts: new Date(r.ts), grams: r.grams, rh: r.rh }))), tray.dryGelGrams))
    setCalSaved(false)
  }

  // Weighed cup (measured liquid), stored on this device
  const cupKey = device && current ? `nada.cup.${device.id}.${current.night}` : null
  const [cup, setCup] = useState('')
  const savedCup = cupKey ? Number(localStorage.getItem(cupKey)) || null : null

  const hm = (d: Date) => d.toLocaleTimeString(locale, { timeZone: TZ, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
  const fmt = (n: number, d = 0) => n.toLocaleString(locale, { maximumFractionDigits: d, minimumFractionDigits: d })
  const field = 'w-full rounded-md border border-ivory/25 bg-navy/50 px-3 py-2 text-ivory tabular'

  return (
    <>
      <PageHeader eyebrow={t('tray.eyebrow')} title={t('tray.title')} />

      <div className="mb-12 flex flex-wrap items-center gap-3">
        <span className="eyebrow">{t('tray.source')}</span>
        {devices.map((d) => (
          <Chip key={d.id} active={source.kind === 'device' && source.id === d.id} onClick={() => setSource({ kind: 'device', id: d.id })}>{d.name}</Chip>
        ))}
        <Chip active={source.kind === 'sim'} onClick={() => setSource(source.kind === 'sim' ? { kind: 'none' } : { kind: 'sim' })}>
          <span className="inline-flex items-center gap-2">{t('tray.simulate')} <Badge kind="simulated" /></span>
        </Chip>
      </div>

      {source.kind === 'none' && (
        <div className="mb-16">
          <Figure label={t('tray.captured')} value={null} unit={t('unit.g')} badge="measured" water size="hero" emptyText={t('tray.awaiting')} />
          <p className="mt-4 max-w-md text-ivory-dim">{API_BASE ? t('tray.awaitingHint') : `${t('tray.noApi')} ${t('tray.awaitingHint')}`}</p>
        </div>
      )}

      {source.kind !== 'none' && (
        <>
          {source.kind === 'sim' && (
            <p className="mb-6 flex flex-wrap items-center gap-3 text-sm text-horizon">
              {t('tray.simReplay')}
              <button className="rounded-full border border-horizon/60 px-3 py-1 hover:border-horizon" onClick={() => setReplayKey((k) => k + 1)}>{t('tray.replay')}</button>
            </p>
          )}
          <section className="grid gap-x-16 gap-y-10 md:grid-cols-[1.4fr_1fr]" aria-live="polite">
            <div>
              <Figure label={t('tray.captured')} value={capturedNow} unit={t('unit.g')} badge={kind} water size="hero" emptyText={t('tray.awaiting')} />
              {latest && <p className="mt-2 text-sm text-ivory-dim">{t('tray.lastReading', { time: hm(new Date(latest.ts)) })}</p>}
              {current?.negativeDrift && <p className="mt-3 max-w-sm text-sm text-horizon">{t('tray.drift')}</p>}
            </div>
            <div className="grid grid-cols-2 content-start gap-8">
              <Figure label={t('tray.rh')} value={latest && Number.isFinite(latest.rh) ? latest.rh : null} unit="%" badge={kind} size="sm" />
              <Figure label={t('tray.temp')} value={latest && Number.isFinite(latest.temp_c) ? latest.temp_c : null} unit="°C" badge={kind} size="sm" digits={1} />
            </div>
          </section>

          {chartPoints.length > 1 && (
            <section className="mt-14">
              <div className="mb-4 flex flex-wrap items-center gap-2">
                <h2 className="eyebrow">{t('tray.curve', { kind: t(`tray.kind.${kind}`) })}</h2>
                <Badge kind="modelled" /><Badge kind={kind} />
              </div>
              <UptakeChart points={chartPoints} measured={series} measuredKind={kind} windowStart={chartNight!.uncover} windowEnd={chartNight!.close} />
            </section>
          )}
          {fc.status !== 'ok' && <div className="mt-10"><ForecastGate state={fc} /></div>}

          <section className="mt-16">
            <h2 className="eyebrow mb-4">{t('tray.errors')}</h2>
            {completeNights.length === 0 ? (
              <p className="text-ivory-dim">{t('tray.noNights')}</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="text-ivory-dim">
                    <tr className="border-b border-ivory/20 text-start">
                      <th className="py-2 pe-4 align-top text-start font-semibold">{t('tray.col.night')}</th>
                      <th className="py-2 pe-4 text-start font-semibold"><span className="flex flex-col items-start gap-1">{t('tray.col.forecast')} <Badge kind="modelled" /></span></th>
                      <th className="py-2 pe-4 text-start font-semibold"><span className="flex flex-col items-start gap-1">{t('tray.col.actual')} <Badge kind={kind} /></span></th>
                      <th className="py-2 align-top text-start font-semibold">{t('tray.col.error')}</th>
                    </tr>
                  </thead>
                  <tbody className="tabular">
                    {completeNights.map((y) => {
                      const f = forecastByNight.get(y.night)
                      const e = f !== undefined ? forecastError(f, y.captured) : null
                      return (
                        <tr key={y.night} className="border-b border-ivory/10">
                          <td className="py-2.5 pe-4 whitespace-nowrap">{new Date(y.night + 'T12:00:00Z').toLocaleDateString(locale, { day: 'numeric', month: 'short', timeZone: 'UTC' })}</td>
                          <td className="py-2.5 pe-4">{f !== undefined ? `${fmt(f)} g` : t('empty.dash')}</td>
                          <td className="py-2.5 pe-4 text-dew">{fmt(y.captured)} g</td>
                          <td className="py-2.5">{e ? `${e.absG > 0 ? '+' : ''}${fmt(e.absG)} g${e.pct !== null ? ` (${e.pct > 0 ? '+' : ''}${fmt(e.pct)}%)` : ''}` : t('empty.dash')}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="mt-14 max-w-xl">
            <button className="rounded-full border border-ivory/40 px-5 py-2.5 hover:border-ivory disabled:opacity-40" onClick={runCal} disabled={!current}>
              {t('tray.calibrate')}
            </button>
            {cal && (
              <div className="mt-4 grid gap-3 text-sm" role="status">
                {cal.warnings.includes('too-few-points') ? <p className="text-ivory-dim">{t('tray.calFew')}</p> : (
                  <>
                    <p className="flex flex-wrap items-center gap-2">
                      {t('tray.calResult', { tau: fmt(cal.tauH, 1), k: fmt(cal.k, 2), rmse: fmt(cal.rmseGrams, 1) })} <Badge kind="modelled" />
                    </p>
                    {cal.warnings.includes('negative-drift') && <p className="text-horizon">{t('tray.calDrift')}</p>}
                    {source.kind === 'sim' ? <p className="text-horizon">{t('tray.calSim')}</p> : calSaved ? <p className="text-dew">{t('tray.calSaved')}</p> : (
                      <button className="w-max rounded-full bg-ivory px-4 py-2 font-semibold text-navy" onClick={() => { saveCalibration('local', { tauH: cal.tauH, k: cal.k }); setCalSaved(true) }}>{t('tray.calUse')}</button>
                    )}
                  </>
                )}
              </div>
            )}
          </section>

          {source.kind === 'device' && current && (
            <section className="mt-14 grid max-w-xl gap-6">
              {savedCup ? (
                <Figure label={t('tray.liquid')} value={savedCup} unit={t('unit.g')} badge="measured" water size="md" />
              ) : chartNight ? (
                <Figure label={t('tray.liquid')} value={current.captured * RELEASE_FRACTION.mid * COLLECTION_EFFICIENCY.mid} unit={t('unit.g')} badge="modelled" water size="md"
                  range={[current.captured * RELEASE_FRACTION.low * COLLECTION_EFFICIENCY.low, current.captured * RELEASE_FRACTION.high * COLLECTION_EFFICIENCY.high]} badgeNote={t('coach.liquidNote')} />
              ) : null}
              <form className="flex items-end gap-3" onSubmit={(e) => { e.preventDefault(); if (cupKey && +cup > 0) { localStorage.setItem(cupKey, String(+cup)); setCup('') } }}>
                <label className="grid flex-1 gap-2"><span className="eyebrow">{t('tray.cup')}</span>
                  <input className={field} type="number" min={0} step={0.1} inputMode="decimal" value={cup} onChange={(e) => setCup(e.target.value)} /></label>
                <button className="rounded-full border border-ivory/40 px-4 py-2 hover:border-ivory">{t('tray.cupSave')}</button>
              </form>
            </section>
          )}
        </>
      )}

      <section className="mt-16 max-w-xl border-t border-ivory/15 pt-10">
        <h2 className="eyebrow mb-2">{t('tray.config')}</h2>
        {device ? (
          <p className="text-sm text-ivory-dim">{t('tray.deviceConfig', { gel: device.gel_g, area: device.area_m2 })}</p>
        ) : (
          <>
            <p className="mb-5 text-sm text-ivory-dim">{t('tray.configHint')}</p>
            <div className="grid grid-cols-2 gap-4">
              <label className="grid gap-2"><span className="eyebrow">{t('tray.gel')}</span>
                <input className={field} type="number" min={1} step={1} inputMode="numeric" value={config.dryGelGrams}
                  onChange={(e) => +e.target.value > 0 && setConfig({ ...config, dryGelGrams: +e.target.value })} /></label>
              <label className="grid gap-2"><span className="eyebrow">{t('tray.area')}</span>
                <input className={field} type="number" min={0.001} step={0.01} inputMode="decimal" value={config.areaM2}
                  onChange={(e) => +e.target.value > 0 && setConfig({ ...config, areaM2: +e.target.value })} /></label>
            </div>
          </>
        )}
      </section>
    </>
  )
}

function nightKeyOf(n: NightForecast) {
  const p = localParts(n.uncover)
  return `${p.y}-${String(p.mo).padStart(2, '0')}-${String(p.d).padStart(2, '0')}`
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-pressed={active} onClick={onClick}
      className={`rounded-full border px-4 py-2 text-sm ${active ? 'border-ivory bg-ivory/10 text-ivory' : 'border-ivory/30 text-ivory-dim hover:border-ivory/60'}`}>
      {children}
    </button>
  )
}
