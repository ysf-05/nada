import { useEffect, useMemo, useState } from 'react'
import { useI18n } from '../i18n/I18n'
import { API_BASE, fetchSummary, usePolling } from '../lib/api'
import { simulatedNetwork, type NetRow } from '../lib/simNetwork'
import { networkCsv } from '../lib/csv'
import { downloadText } from '../lib/reminders'
import { SITES } from '../lib/sites'
import { PageHeader } from '../design/PageHeader'
import { Badge } from '../design/Badge'
import { Figure } from '../design/Figure'
import { TrayMap } from '../design/TrayMap'

export default function Network() {
  const { t, lang, locale } = useI18n()
  const summary = usePolling(API_BASE ? fetchSummary : null, 60_000, [])
  const [showSim, setShowSim] = useState(false)
  const [sim, setSim] = useState<NetRow[] | null>(null)

  useEffect(() => {
    if (!showSim || sim) return
    const ctl = new AbortController()
    simulatedNetwork(ctl.signal).then(setSim).catch(() => {})
    return () => ctl.abort()
  }, [showSim, sim])

  const measured: NetRow[] = useMemo(
    () => (summary.status === 'ok'
      ? summary.data.map((s) => ({
          provenance: 'measured' as const, id: s.device.id, name: s.device.name, siteId: s.device.site_id, lat: s.device.lat, lon: s.device.lon,
          nights: s.nights.map((n) => ({ night: n.night, captured: n.captured, forecast: n.forecast ? { low: n.forecast.grams_low, mid: n.forecast.grams_mid, high: n.forecast.grams_high } : null })),
        }))
      : []),
    [summary],
  )
  const fmt = (n: number, d = 0) => n.toLocaleString(locale, { maximumFractionDigits: d, minimumFractionDigits: d })
  const siteName = (id: string | null) => SITES.find((s) => s.id === id)?.name[lang] ?? id ?? t('empty.dash')
  const totalL = (rows: NetRow[]) => rows.reduce((a, r) => a + r.nights.reduce((b, n) => b + n.captured, 0), 0) / 1000
  const meanErr = (rows: NetRow[]) => {
    const e = rows.flatMap((r) => r.nights.filter((n) => n.forecast && n.captured > 0).map((n) => Math.abs(n.forecast!.mid - n.captured) / n.captured * 100))
    return e.length ? e.reduce((a, b) => a + b, 0) / e.length : null
  }

  const mapTrays = [
    ...measured.map((r) => ({ id: r.id, name: r.name, lat: r.lat, lon: r.lon, simulated: false, label: lastLabel(r) })),
    ...(showSim && sim ? sim.map((r) => ({ id: r.id, name: r.name, lat: r.lat, lon: r.lon, simulated: true, label: `${lastLabel(r)} (${t('badge.simulated')})` })) : []),
  ]
  function lastLabel(r: NetRow) { const n = r.nights.at(-1); return n ? `${n.night}: ${fmt(n.captured)} g` : t('tray.awaiting') }

  const Table = ({ rows, kind }: { rows: NetRow[]; kind: 'measured' | 'simulated' }) => (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[40rem] text-sm">
        <thead className="text-ivory-dim">
          <tr className="border-b border-ivory/20">
            <th className="py-3 pe-4 text-start align-top font-semibold">{t('network.col.tray')}</th>
            <th className="py-3 pe-4 text-start align-top font-semibold">{t('network.col.site')}</th>
            <th className="py-3 pe-4 text-start align-top font-semibold"><span className="flex flex-col items-start gap-1">{t('network.col.lastNight')}<Badge kind={kind} /></span></th>
            <th className="py-3 pe-4 text-start align-top font-semibold"><span className="flex flex-col items-start gap-1">{t('network.col.fvm')}<span className="flex gap-1"><Badge kind="modelled" /><Badge kind={kind} /></span></span></th>
            <th className="py-3 text-start align-top font-semibold"><span className="flex flex-col items-start gap-1">{t('network.col.total')}<Badge kind={kind} /></span></th>
          </tr>
        </thead>
        <tbody className="tabular">
          {rows.map((r) => {
            const n = r.nights.at(-1)
            const total = r.nights.reduce((a, x) => a + x.captured, 0) / 1000
            return (
              <tr key={r.id} className="border-b border-ivory/10">
                <td className="py-3 pe-4 font-semibold">{r.name}</td>
                <td className="py-3 pe-4 text-ivory-dim">{siteName(r.siteId)}</td>
                <td className="py-3 pe-4 text-dew">{n ? `${fmt(n.captured)} g` : t('tray.awaiting')}</td>
                <td className="py-3 pe-4">{n?.forecast ? <>{fmt(n.forecast.mid)} g / <span className="text-dew">{fmt(n.captured)} g</span> <span className="text-ivory-dim">({n.forecast.mid - n.captured > 0 ? '+' : ''}{fmt(((n.forecast.mid - n.captured) / Math.max(1, n.captured)) * 100)}%)</span></> : t('empty.dash')}</td>
                <td className="py-3 text-dew">{fmt(total, 2)} L</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )

  return (
    <>
      <PageHeader eyebrow={t('network.eyebrow')} title={t('network.title')} />
      <TrayMap trays={mapTrays} ariaLabel={t('network.mapLabel')} />
      <p className="mt-2 text-xs text-ivory-dim">
        <span className="me-4 inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full border border-ivory bg-dew" />{t('badge.measured')}</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full border border-dashed border-horizon" />{t('badge.simulated')}</span>
      </p>

      <section className="mt-14">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <h2 className="eyebrow">{t('network.measuredHeading')}</h2>
          <button className="rounded-full border border-ivory/40 px-4 py-2 text-sm hover:border-ivory disabled:opacity-40" disabled={measured.length === 0}
            onClick={() => downloadText(`nada-network-measured-${new Date().toISOString().slice(0, 10)}.csv`, networkCsv(measured), 'text/csv')}>
            {t('network.export')}
          </button>
        </div>
        {summary.status === 'loading' && <p className="text-ivory-dim">{t('network.loading')}</p>}
        {summary.status === 'error' && <p className="text-horizon">{t('network.error')}</p>}
        {(summary.status === 'off' || (summary.status === 'ok' && measured.length === 0)) && (
          <p className="text-ivory-dim">{t('tray.awaiting')}. {API_BASE ? t('network.none') : t('tray.noApi')}</p>
        )}
        {measured.length > 0 && (
          <>
            <div className="mb-10 grid grid-cols-2 gap-8 md:grid-cols-3">
              <Figure label={t('network.allTotal')} value={totalL(measured)} unit={t('unit.L')} badge="measured" water digits={2} />
              <Figure label={t('network.nights')} value={measured.reduce((a, r) => a + r.nights.length, 0)} unit="" badge="measured" />
              <Figure label={t('network.meanError')} value={meanErr(measured)} unit="%" badge="modelled" emptyText={t('empty.dash')} />
            </div>
            <Table rows={measured} kind="measured" />
            <p className="mt-3 text-xs text-ivory-dim">{t('network.totalNote')}</p>
          </>
        )}
      </section>

      <section className="mt-16">
        <label className="inline-flex cursor-pointer items-center gap-3">
          <input type="checkbox" checked={showSim} onChange={(e) => setShowSim(e.target.checked)} className="h-5 w-5 accent-[#e3a857]" />
          <span>{t('network.simToggle')}</span> <Badge kind="simulated" />
        </label>
        {showSim && (
          <div className="mt-8 border-s-2 border-dashed border-horizon/60 ps-5">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
              <h2 className="eyebrow text-horizon">{t('network.simHeading')}</h2>
              <button className="rounded-full border border-horizon/60 px-4 py-2 text-sm text-horizon hover:border-horizon disabled:opacity-40" disabled={!sim}
                onClick={() => sim && downloadText(`nada-network-simulated-${new Date().toISOString().slice(0, 10)}.csv`, networkCsv(sim), 'text/csv')}>
                {t('network.exportSim')}
              </button>
            </div>
            {!sim ? <p className="text-ivory-dim">{t('network.loading')}</p> : (
              <>
                <div className="mb-10 grid grid-cols-2 gap-8 md:grid-cols-3">
                  <Figure label={t('network.allTotal')} value={totalL(sim)} unit={t('unit.L')} badge="simulated" water digits={2} />
                  <Figure label={t('network.nights')} value={sim.reduce((a, r) => a + r.nights.length, 0)} unit="" badge="simulated" />
                  <Figure label={t('network.meanError')} value={meanErr(sim)} unit="%" badge="simulated" />
                </div>
                <Table rows={sim} kind="simulated" />
                <p className="mt-3 max-w-2xl text-xs text-ivory-dim">{t('network.simNote')}</p>
              </>
            )}
          </div>
        )}
      </section>
    </>
  )
}
