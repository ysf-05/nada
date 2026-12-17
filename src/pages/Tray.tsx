import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Pause, Play, RotateCcw, Scale, Sparkles, Radio } from 'lucide-react'
import { useI18n } from '@/i18n/I18n'
import { useNight } from '@/lib/useNight'
import { useTrayConfig, saveCalibration } from '@/lib/trayConfig'
import { simulateNight, SIM_TRAYS } from '@/lib/simulate'
import { API_BASE, fetchReadings, fetchSummary, usePolling } from '@/lib/api'
import { calibrate, cleanSeries, forecastError, localParts, nightlyYields, type CalibrationResult, type NightForecast, type Reading } from '@/model'
import { Badge, Flag, Panel, btn, useFmt, type Prov } from '@/components/thamad/bits'
import { phaseForHour, useSky, type Phase } from '@/components/sky/Sky'
import { cn } from '@/lib/utils'

type Src = { kind: 'none' } | { kind: 'sim'; id: string } | { kind: 'dev'; id: string }
interface Cup { at: string; g: number }
const CUP_KEY = 'thamad.cups'

const SIM_ICON_COLOR: Record<Phase, string> = {
  sunset: 'text-[hsl(276_74%_78%)]',
  night: 'text-[hsl(252_78%_78%)]',
  sunrise: 'text-[hsl(216_82%_76%)]',
  day: 'text-[hsl(198_84%_74%)]',
}

export default function TrayPage() {
  const { t, lang } = useI18n()
  const { phase } = useSky()
  const [src, setSrc] = useState<Src>({ kind: 'sim', id: SIM_TRAYS[0].id })
  const summary = usePolling(API_BASE ? (s) => fetchSummary(s) : null, 60000, [])
  const devices = summary.status === 'ok' ? summary.data : []
  useEffect(() => {
    if (devices.length > 0 && src.kind === 'sim') {
      setSrc({ kind: 'dev', id: devices[0].device.id })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [devices.length])

  return (
    <div className="space-y-4">
      {/* Clean, non-redundant page heading */}
      <div className="text-sky">
        <div className="eyebrow mb-1">{lang === 'ar' ? 'القياس المباشر · الظفرة' : 'Al Dhafra Telemetry'}</div>
        <h1 className="font-display text-3xl font-normal leading-[1.05] md:text-4xl">{t('tray.title')}</h1>
      </div>

      {/* Clean, left-aligned "Data from" pane with comfortable breathing room */}
      <Panel className="px-5 py-3.5 md:px-6 md:py-4">
        <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2">
          <div className="eyebrow shrink-0">{t('tray.source')}</div>
          <div className="flex flex-wrap items-center gap-2">
            {devices.map((d) => (
              <SrcBtn key={d.device.id} on={src.kind === 'dev' && src.id === d.device.id} onClick={() => setSrc({ kind: 'dev', id: d.device.id })} testId={`button-src-${d.device.id}`}>
                <Radio className="h-3.5 w-3.5 text-[hsl(170_55%_70%)]" />{d.device.name}
              </SrcBtn>
            ))}
            {SIM_TRAYS.map((s) => {
              const active = src.kind === 'sim' && src.id === s.id
              return (
                <SrcBtn key={s.id} on={active} onClick={() => setSrc({ kind: 'sim', id: s.id })} dashed testId={`button-src-${s.id}`}>
                  <Sparkles className={cn('h-3.5 w-3.5 transition-colors duration-[1500ms]', active ? 'text-[hsl(232_45%_18%)]' : SIM_ICON_COLOR[phase])} />
                  {s.name}
                </SrcBtn>
              )
            })}
          </div>
        </div>
        {src.kind === 'sim' && (
          <div className="mt-3 flex flex-wrap items-center gap-2.5 border-t border-[hsl(38_40%_90%/.08)] pt-2.5 text-xs text-[hsl(38_35%_88%/.74)]">
            <Badge kind="simulated" />
            <span>{t('tray.demoBanner')}</span>
          </div>
        )}
      </Panel>

      {src.kind === 'none' && <Awaiting />}
      {src.kind === 'sim' && <SimView key={src.id} id={src.id} />}
      {src.kind === 'dev' && (
        <DevView
          key={src.id}
          id={src.id}
          gel={devices.find((d) => d.device.id === src.id)?.device.gel_g}
          area={devices.find((d) => d.device.id === src.id)?.device.area_m2}
        />
      )}
    </div>
  )
}

function SrcBtn({ on, onClick, children, dashed, testId }: { on: boolean; onClick: () => void; children: ReactNode; dashed?: boolean; testId: string }) {
  return (
    <button onClick={onClick} data-testid={testId} className={cn('inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs transition-colors', dashed && 'border-dashed', on ? 'border-[hsl(38_50%_92%)] bg-[hsl(38_50%_92%)] text-[hsl(232_45%_10%)] font-medium' : 'border-[hsl(38_40%_90%/.2)] hover:bg-[hsl(38_40%_90%/.08)]')}>
      {children}
    </button>
  )
}

function Awaiting() {
  const { t } = useI18n()
  return (
    <Panel className="flex min-h-[260px] flex-col items-center justify-center text-center" data-testid="status-awaiting">
      <svg viewBox="0 0 120 60" className="mb-6 w-32 opacity-70"><path d="M10 40 L110 40 L102 54 L18 54Z" fill="none" stroke="currentColor" strokeWidth="1" /><path d="M10 40 Q60 0 110 40" fill="none" stroke="currentColor" strokeDasharray="3 4" strokeWidth="1" /></svg>
      <h2 className="font-display text-4xl">{t('tray.awaiting')}</h2>
      <p className="mt-2 max-w-sm text-sm opacity-65">{t('tray.awaitingHint')}</p>
    </Panel>
  )
}

function SimView({ id }: { id: string }) {
  const { t } = useI18n()
  const { setOverride } = useSky()
  const state = useNight()
  const [tray] = useTrayConfig()
  const sim = SIM_TRAYS.find((s) => s.id === id)!
  const night = state.status === 'ready' ? state.night : null
  const all = useMemo(() => (night ? simulateNight(night, tray.dryGelGrams, sim.seed) : []), [night, tray.dryGelGrams, sim.seed])
  const [idx, setIdx] = useState(1)
  const [playing, setPlaying] = useState(true)

  useEffect(() => {
    setIdx(1)
    setPlaying(true)
  }, [all])

  useEffect(() => {
    if (!playing || idx >= all.length) return
    const h = setTimeout(() => setIdx((i) => i + 1), 333)
    return () => clearTimeout(h)
  }, [idx, playing, all.length])

  const visible = useMemo(() => all.slice(0, Math.max(1, idx)), [all, idx])
  const currentTs = visible[visible.length - 1]?.ts

  // Sync the live Al Dhafra sky theme (Sunset -> Night -> Sunrise -> Day) with the simulation's current timestamp
  const simPhase = useMemo(() => {
    if (!currentTs) return null
    const p = localParts(new Date(currentTs))
    return phaseForHour(p.h, p.mi)
  }, [currentTs])

  useEffect(() => {
    if (simPhase) setOverride(simPhase)
  }, [simPhase, setOverride])

  useEffect(() => () => setOverride(null), [setOverride])

  if (!night) return <Panel><div className="h-44 animate-pulse rounded-xl bg-[hsl(38_40%_90%/.06)]" /></Panel>

  const controls = (
    <div className="flex flex-wrap items-center gap-2 text-xs">
      <button
        className={cn(btn.ghost, 'px-3 py-1.5 text-xs')}
        onClick={() => {
          if (idx >= all.length) {
            setIdx(1)
            setPlaying(true)
          } else {
            setPlaying((p) => !p)
          }
        }}
        data-testid="button-playpause"
      >
        {playing && idx < all.length ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
        {playing && idx < all.length ? t('tray.pause') : t('tray.play')}
      </button>
      <button
        className={cn(btn.ghost, 'px-3 py-1.5 text-xs')}
        onClick={() => { setIdx(1); setPlaying(true) }}
        data-testid="button-replay"
      >
        <RotateCcw className="h-3.5 w-3.5" />
        {t('tray.replay')}
      </button>
    </div>
  )

  return (
    <Live
      readings={visible}
      prov="simulated"
      night={night}
      gel={tray.dryGelGrams}
      since={night.uncover}
      until={all.length ? new Date(all[all.length - 1].ts) : undefined}
      forecastFor={() => night.grams}
      headerControls={controls}
    />
  )
}

function DevView({ id, gel, area }: { id: string; gel?: number; area?: number }) {
  const { t } = useI18n()
  const f = useFmt()
  const state = useNight()
  const from = useMemo(() => new Date(Date.now() - 36 * 3600000).toISOString(), [])
  const rs = usePolling((s) => fetchReadings(id, from, s), 60000, [id])
  const readings = rs.status === 'ok' ? rs.data : []
  const night = state.status === 'ready' ? state.night : null
  const ys = useMemo(() => nightlyYields(readings), [readings])
  const since = ys.length ? ys[ys.length - 1].baselineAt : readings.length ? new Date(readings[0].ts) : new Date()
  return (
    <>
      {gel && area && <p className="text-xs opacity-60">{t('tray.deviceConfig', { gel: f.n(gel), area: f.n(area, 2) })}</p>}
      {rs.status === 'loading' && <Panel><div className="h-40 animate-pulse rounded-xl bg-[hsl(38_40%_90%/.06)]" /></Panel>}
      {rs.status === 'error' && <Flag>{t('network.error')}</Flag>}
      {readings.length > 0 ? <Live readings={readings} prov="measured" night={night} gel={gel ?? 100} since={since} forecastFor={() => night?.grams ?? null} canSave /> : rs.status === 'ok' && <Awaiting />}
    </>
  )
}

function Live({
  readings,
  prov,
  night,
  gel,
  since,
  until,
  forecastFor,
  canSave,
  headerControls,
}: {
  readings: Reading[]
  prov: Prov
  night: NightForecast | null
  gel: number
  since: Date
  until?: Date
  forecastFor: (n: string) => { low: number; mid: number; high: number } | null
  canSave?: boolean
  headerControls?: ReactNode
}) {
  const { t, lang, dir } = useI18n()
  const f = useFmt()
  const last = readings[readings.length - 1]
  const tonight = readings.filter((r) => +new Date(r.ts) >= +since)
  const base = tonight.length ? Math.min(...tonight.slice(0, 3).map((r) => r.grams)) : last.grams
  const captured = last.grams - base
  const drift = tonight.some((r) => r.grams < base - 2)
  const series = tonight.map((r) => ({ x: +new Date(r.ts), w: r.grams - base }))
  const endMs = until
    ? +until
    : night
      ? Math.max(+night.close + 2 * 3600000, +new Date(last.ts))
      : +new Date(last.ts)
  const model = night
    ? night.points
        .filter((p) => +p.time >= +since && +p.time <= endMs)
        .map((p) => ({ x: +p.time, m: p.mid }))
    : []
  const xStart = +since
  const xEnd = Math.max(endMs, model.length ? model[model.length - 1].x : xStart)
  const chartData = useMemo(() => {
    const byX = new Map<number, { x: number; m?: number; w?: number }>()
    for (const p of model) byX.set(p.x, { x: p.x, m: p.m })
    for (const p of series) {
      const existing = byX.get(p.x)
      if (existing) existing.w = p.w
      else byX.set(p.x, { x: p.x, w: p.w })
    }
    return Array.from(byX.values()).sort((a, b) => a.x - b.x)
  }, [model, series])
  const xTicks = useMemo(() => {
    if (xEnd <= xStart) return undefined
    const stepMs = 2 * 3600000
    const ticks: number[] = []
    for (let t0 = xStart; t0 <= xEnd; t0 += stepMs) ticks.push(t0)
    if (ticks.length && xEnd - ticks[ticks.length - 1] > 3600000) ticks.push(xEnd)
    return ticks
  }, [xStart, xEnd])
  const ys = useMemo(() => nightlyYields(readings), [readings])
  const [cal, setCal] = useState<CalibrationResult | null>(null)
  const [saved, setSaved] = useState(false)
  const runCal = () => {
    try {
      const s = cleanSeries(tonight.map((r) => ({ ts: new Date(r.ts), grams: r.grams, rh: r.rh })))
      setCal(calibrate(s, gel)); setSaved(false)
    } catch { setCal({ tauH: NaN, k: NaN, rmseGrams: NaN, n: 0, warnings: ['too-few-points'] }) }
  }
  const tick = { fill: 'hsl(38 25% 85% / .65)', fontSize: 11 }
  const curveTitle = lang === 'ar' ? 'منحنى الامتصاص' : 'Uptake curve'
  const traySeriesName = lang === 'ar' ? 'قراءة الوعاء' : 'Tray reading'
  const calEyebrow = lang === 'ar' ? 'المعايرة' : 'Calibration'
  const calSubtitle = lang === 'ar'
    ? 'اضبط منحنى النموذج المحلي استناداً إلى قراءات هذه الليلة.'
    : 'Fit the local uptake curve to this night’s readings.'

  return (
    <div className="space-y-4">
      {/* 1. GRAPH FIRST — clean non-redundant legend, fits above the fold with the live numbers underneath */}
      <Panel className="px-5 py-4 md:px-6 md:py-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
            <div className="eyebrow">{curveTitle}</div>
            <span className="flex items-center gap-2 text-xs text-[hsl(38_38%_90%/.82)]">
              <span className="h-0.5 w-4 border-t-2 border-dashed border-[hsl(36_90%_74%)]" />
              {t('chart.mid')}
            </span>
            <span className="flex items-center gap-2 text-xs text-[hsl(38_38%_90%/.82)]">
              <span className="h-0.5 w-4 bg-[hsl(170_55%_68%)]" />
              {traySeriesName}
            </span>
          </div>
          {headerControls}
        </div>
        <div className="h-[200px]" dir="ltr" data-testid="chart-tray">
          <ResponsiveContainer>
            <LineChart data={chartData} margin={{ top: 8, right: 16, left: -8, bottom: 2 }}>
              <CartesianGrid stroke="hsl(38 40% 90% / .06)" vertical={false} />
              <XAxis
                dataKey="x"
                type="number"
                scale="time"
                domain={[xStart, xEnd]}
                ticks={xTicks}
                tickFormatter={(v: number) => f.time(new Date(v))}
                tick={tick}
                axisLine={false}
                tickLine={false}
                minTickGap={36}
                reversed={dir === 'rtl'}
              />
              <YAxis tick={tick} axisLine={false} tickLine={false} width={44} orientation={dir === 'rtl' ? 'right' : 'left'} />
              <Tooltip labelFormatter={(v) => f.time(new Date(Number(v)))} formatter={(v: number) => `${f.n(v, 1)} ${t('unit.g')}`} contentStyle={{ background: 'hsl(232 42% 11% / .95)', border: '1px solid hsl(38 40% 90% / .15)', borderRadius: 12, fontSize: 12 }} />
              {model.length > 0 && <Line dataKey="m" name={t('chart.mid')} stroke="hsl(36 90% 74%)" strokeWidth={2} strokeDasharray="5 4" dot={false} connectNulls isAnimationActive={false} />}
              <Line dataKey="w" name={traySeriesName} stroke="hsl(170 55% 68%)" strokeWidth={2.2} dot={false} connectNulls isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Panel>

      {/* 2. CHANGING NUMBERS DIRECTLY UNDER THE GRAPH — calm, clean, uncluttered 3-column strip */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Panel className="px-5 py-4" delay={0.05}>
          <div className="mb-1.5 text-xs font-medium text-[hsl(38_42%_92%/.85)]">{t('tray.captured')}</div>
          <div className="num font-display text-4xl leading-none md:text-5xl" data-testid="text-captured">
            {f.n(captured, 1)}
            <span className="ms-1.5 font-sans text-base opacity-65">{t('unit.g')}</span>
          </div>
          <div className="mt-2 text-[11px] opacity-60">{t('tray.lastReading', { time: f.time(new Date(last.ts)) })}</div>
          {drift && <div className="mt-3"><Flag>{t('tray.drift')}</Flag></div>}
        </Panel>

        <Panel className="px-5 py-4" delay={0.08}>
          <div className="mb-1.5 text-xs font-medium text-[hsl(38_42%_92%/.85)]">{t('tray.sensorRh')}</div>
          <div className="num font-display text-4xl leading-none md:text-5xl" data-testid="text-sensor-rh">
            {f.n(last.rh)}
            <span className="ms-1 font-sans text-base opacity-65">{t('unit.pct')}</span>
          </div>
          <div className="mt-2 text-[11px] opacity-60">{t('tray.lastReading', { time: f.time(new Date(last.ts)) })}</div>
        </Panel>

        <Panel className="px-5 py-4" delay={0.11}>
          <div className="mb-1.5 text-xs font-medium text-[hsl(38_42%_92%/.85)]">{t('tray.sensorTemp')}</div>
          <div className="num font-display text-4xl leading-none md:text-5xl" data-testid="text-sensor-temp">
            {f.n(last.temp_c, 1)}
            <span className="ms-1 font-sans text-base opacity-65">{t('unit.c')}</span>
          </div>
          <div className="mt-2 text-[11px] opacity-60">{t('tray.lastReading', { time: f.time(new Date(last.ts)) })}</div>
        </Panel>
      </div>

      {/* 3. SPACIOUS LOWER ROW — Forecast Error table alongside snug Tray Setup */}
      <div className="grid items-stretch gap-5 pt-2 lg:grid-cols-12">
        <Panel className="lg:col-span-7 px-5 py-5 md:px-6" delay={0.15}>
          <div className="eyebrow mb-4">{t('tray.errors')}</div>
          {ys.length === 0 ? (
            <p className="text-sm opacity-60">{t('tray.noNights')}</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="num w-full border-collapse text-sm" data-testid="table-errors">
                <thead>
                  <tr className="border-b border-[hsl(38_40%_90%/.12)] text-[11px] text-[hsl(38_35%_88%/.78)]">
                    <th className="pb-3 pe-4 text-start font-medium align-bottom">{t('tray.col.night')}</th>
                    <th className="pb-3 px-3 text-center font-medium align-bottom">
                      <div className="inline-flex flex-col items-center gap-1.5">
                        <Badge kind="modelled" />
                        <span>{t('tray.col.forecast')}</span>
                      </div>
                    </th>
                    <th className="pb-3 px-3 text-center font-medium align-bottom">
                      <div className="inline-flex flex-col items-center gap-1.5">
                        <Badge kind={prov} />
                        <span>{t('tray.col.actual')}</span>
                      </div>
                    </th>
                    <th className="pb-3 px-3 text-center font-medium align-bottom">{t('tray.col.error')}</th>
                  </tr>
                </thead>
                <tbody>
                  {ys.map((y) => {
                    const fc = forecastFor(y.night)
                    const e = fc ? forecastError(fc.mid, y.captured) : null
                    return (
                      <tr key={y.night} className="border-b border-[hsl(38_40%_90%/.07)] last:border-b-0">
                        <td className="py-3 pe-4 text-start whitespace-nowrap text-[hsl(38_45%_94%)]">{y.night}</td>
                        <td className="py-3 px-3 text-center whitespace-nowrap">{fc ? `${f.n(fc.mid, 1)} ${t('unit.g')}` : '—'}</td>
                        <td className="py-3 px-3 text-center whitespace-nowrap">{f.n(y.captured, 1)} {t('unit.g')}</td>
                        <td className="py-3 px-3 text-center whitespace-nowrap text-[hsl(38_45%_92%/.9)]">
                          {e ? `${e.absG > 0 ? '+' : ''}${f.n(e.absG, 1)} ${t('unit.g')}${e.pct !== null ? ` (${f.n(e.pct, 0)}%)` : ''}` : '—'}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Panel>

        <div className="lg:col-span-5">
          <Config />
        </div>
      </div>

      {/* 4. CENTERED CALIBRATION CARD AT THE BOTTOM MIDDLE OF THE PAGE */}
      <div className="pt-1">
        <Panel className="mx-auto max-w-xl px-6 py-5 text-center" delay={0.2}>
          <div className="eyebrow">{calEyebrow}</div>
          <p className="mt-1.5 text-xs text-[hsl(38_35%_88%/.72)]">{calSubtitle}</p>
          <div className="mt-4 flex justify-center">
            <button className={btn.primary} onClick={runCal} data-testid="button-calibrate">
              <Sparkles className="h-4 w-4" />
              {t('tray.calibrate')}
            </button>
          </div>
          {cal && (
            <div className="mt-4 space-y-3 border-t border-[hsl(38_40%_90%/.1)] pt-3.5 text-sm">
              {cal.warnings.includes('too-few-points') ? <Flag>{t('tray.calFew')}</Flag> : (
                <>
                  <p className="num" data-testid="text-cal-result">
                    {t('tray.calResult', { tau: f.n(cal.tauH, 2), k: f.n(cal.k, 2), rmse: f.n(cal.rmseGrams, 1) })} <Badge kind={prov} />
                  </p>
                  {cal.warnings.includes('negative-drift') && <Flag>{t('tray.calDrift')}</Flag>}
                  {prov === 'simulated' ? (
                    <p className="text-xs opacity-70">{t('tray.calSim')}</p>
                  ) : canSave && (
                    <button
                      className={btn.ghost}
                      onClick={() => { saveCalibration('local', { tauH: cal.tauH, k: cal.k }); setSaved(true) }}
                      data-testid="button-cal-use"
                    >
                      {t('tray.calUse')}
                    </button>
                  )}
                  {saved && <p className="text-xs text-[hsl(170_55%_74%)]">{t('tray.calSaved')}</p>}
                </>
              )}
            </div>
          )}
        </Panel>
      </div>

      {prov === 'measured' && <CupLog />}
    </div>
  )
}

function CupLog() {
  const { t } = useI18n()
  const f = useFmt()
  const [cups, setCups] = useState<Cup[]>(() => { try { return JSON.parse(localStorage.getItem(CUP_KEY) ?? '[]') as Cup[] } catch { return [] } })
  const [g, setG] = useState('')
  useEffect(() => localStorage.setItem(CUP_KEY, JSON.stringify(cups)), [cups])
  return (
    <Panel>
      <div className="eyebrow mb-4">{t('tray.cupLog')}</div>
      <form className="flex flex-wrap items-end gap-3" onSubmit={(e) => { e.preventDefault(); const v = Number(g); if (v >= 0 && g !== '') { setCups((c) => [{ at: new Date().toISOString(), g: v }, ...c]); setG('') } }}>
        <label className="text-[13px] font-medium text-[hsl(38_48%_94%)]">{t('tray.cup')}<input type="number" min={0} step="0.1" value={g} onChange={(e) => setG(e.target.value)} className={cn(btn.input, 'mt-1.5 w-40')} data-testid="input-cup" /></label>
        <button className={btn.primary} data-testid="button-cup-save"><Scale className="h-4 w-4" />{t('tray.cupSave')}</button>
      </form>
      <div className="mt-4 space-y-1 text-sm">
        {cups.length === 0 ? <p className="opacity-55 text-xs">{t('tray.cupNone')}</p> : cups.slice(0, 6).map((c) => (
          <div key={c.at} className="num flex items-center justify-between border-t border-[hsl(38_40%_90%/.08)] py-2"><span className="opacity-70">{f.day(new Date(c.at))}</span><span>{f.n(c.g, 1)} {t('unit.g')} <Badge kind="measured" /></span></div>
        ))}
      </div>
    </Panel>
  )
}

function Config() {
  const { t } = useI18n()
  const [tray, setTray] = useTrayConfig()
  return (
    <Panel className="h-full px-5 py-5 md:px-6" delay={0.18}>
      <div className="eyebrow mb-4">{t('tray.config')}</div>
      <div className="grid grid-cols-2 gap-3.5">
        <label className="block">
          <span className="mb-1.5 block text-[13px] font-medium text-[hsl(38_48%_94%)]">{t('tray.gel')}</span>
          <input
            type="number"
            min={1}
            value={tray.dryGelGrams}
            onChange={(e) => { const v = Number(e.target.value); if (v > 0) setTray({ ...tray, dryGelGrams: v }) }}
            className={btn.input}
            data-testid="input-gel"
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[13px] font-medium text-[hsl(38_48%_94%)]">{t('tray.area')}</span>
          <input
            type="number"
            min={0.001}
            step="0.01"
            value={tray.areaM2}
            onChange={(e) => { const v = Number(e.target.value); if (v > 0) setTray({ ...tray, areaM2: v }) }}
            className={btn.input}
            data-testid="input-area"
          />
        </label>
      </div>
      <p className="mt-3 text-xs text-[hsl(38_35%_88%/.65)]">{t('tray.configHint')}</p>
    </Panel>
  )
}
