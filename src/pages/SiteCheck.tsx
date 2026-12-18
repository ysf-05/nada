import { lazy, Suspense, useState } from 'react'
import { Link } from 'wouter'
import { ArrowRight, FileCheck2, Gauge, MoonStar, Package, ShieldCheck } from 'lucide-react'
import { useI18n } from '@/i18n/I18n'
import { useSite } from '@/lib/SiteContext'
import { SITES, climateFor } from '@/lib/sites'
import { VERDICT_SHARE, bestMonth, useSiteYield, worstMonth, yearMean, type SiteYield } from '@/lib/yieldData'
import { Badge, ErrorBox, PageHead, Panel, Skel, Stat, btn, useFmt } from '@/components/thamad/bits'
import { cn } from '@/lib/utils'
import { M3H_PER_CFM, useAcSetup } from '@/lib/acSetup'
import { CONDENSATE_SOURCE, GROUNDWATER_SOURCE, SPLIT_UNIT_SOURCE } from '@/model'
import type { Range } from '@/model'

const chartChunk = import('@/components/thamad/MonthlyChart')
const MonthlyChart = lazy(() => chartChunk.then((m) => ({ default: m.MonthlyChart })))

export function monthName(m: number, locale: string, style: 'long' | 'short' = 'long') {
  return new Date(Date.UTC(2025, m - 1, 15)).toLocaleDateString(locale, { month: style, timeZone: 'UTC' })
}

export default function SiteCheck() {
  const { t, lang } = useI18n()
  const { site } = useSite()
  const clim = climateFor(site)
  const y = useSiteYield(clim.id)
  const name = site.id === 'device' ? t('site.device') : site.name[lang]
  const climName = SITES.find((s) => s.climateId === clim.id)?.name[lang] ?? clim.id
  return (
    <div>
      <PageHead eyebrow={t('check.eyebrow')} title={t('check.title', { site: name })}>
        {clim.km > 0 && <span>{t('check.nearest', { site: climName, km: Math.round(clim.km) })}</span>}
      </PageHead>
      {y.status === 'loading' && <div className="space-y-4" data-testid="status-loading"><p className="text-xs opacity-70">{t('check.loading', { site: name })}</p><Skel className="h-40" /><Skel className="h-72" /></div>}
      {y.status === 'error' && <ErrorBox text={t('check.error')} retry={() => location.reload()} label={t('tonight.retry')} />}
      {y.status === 'ok' && <Ready y={y.data} />}
    </div>
  )
}

function Ready({ y }: { y: SiteYield }) {
  const { t, locale } = useI18n()
  const f = useFmt()
  const rng = (r: Range, k = 1) => `\u2066${f.n(Math.min(r.low, r.mid, r.high) * k)}–${f.n(Math.max(r.low, r.mid, r.high) * k)}\u2069`
  const [view, setView] = useState<'machine' | 'tray' | 'ac'>('machine')
  const rated = y.awg.ratedLPerDay
  const avg = { low: yearMean(y.awg.months, 'low'), mid: yearMean(y.awg.months, 'mid'), high: yearMean(y.awg.months, 'high') }
  const share = avg.mid / rated
  const worst = worstMonth(y.awg.months), best = bestMonth(y.awg.months)
  const tWorst = worstMonth(y.tray.months), tBest = bestMonth(y.tray.months)
  const tAvg = { low: yearMean(y.tray.months, 'low'), mid: yearMean(y.tray.months, 'mid'), high: yearMean(y.tray.months, 'high') }
  const partKey = worst.p90.mid < 0.05 * rated ? 'check.verdict.partTank' : 'check.verdict.part'
  const verdict = share >= VERDICT_SHARE.works ? t('check.verdict.works') : share >= VERDICT_SHARE.part ? t(partKey, { month: monthName(worst.month, locale) }) : t('check.verdict.rarely')

  return (
    <div className="space-y-6">
      <Panel className="grid gap-8 md:grid-cols-[1.1fr_1fr]">
        <div>
          <div className="mb-2 flex flex-wrap items-center gap-2 text-xs font-medium">{t('check.shareRated')} <Badge kind="modelled" /></div>
          <div className="num font-display text-[6.5rem] leading-none md:text-[8.5rem]" data-testid="text-share">{f.n(share * 100)}<span className="text-4xl opacity-70">%</span></div>
          <div className="num mt-1 text-sm opacity-75">{t('chart.band')}: {f.n((avg.low / rated) * 100)}–{f.n((avg.high / rated) * 100)}%</div>
          <p className="mt-3 flex flex-wrap items-center gap-2 text-xs opacity-75">{t('check.shareRatedSub', { unit: y.awg.unit, rated: f.n(rated) })} <Badge kind="source" /></p>
        </div>
        <div className="flex flex-col justify-between gap-6">
          <div>
            <div className="eyebrow mb-2">{t('check.verdict')}</div>
            <p className="font-display text-2xl leading-snug md:text-3xl" data-testid="text-verdict">{verdict}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/plan" className={btn.primary} data-testid="link-plan"><Package className="h-4 w-4" />{t('check.toPlan')}</Link>
            <Link href="/certificate" className={btn.ghost} data-testid="link-certificate"><FileCheck2 className="h-4 w-4" />{t('check.toCertificate')}</Link>
          </div>
        </div>
      </Panel>

      <Panel delay={0.08}>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="eyebrow">{t('check.chartTitle', { from: y.from.slice(0, 4), to: y.to.slice(0, 4) })}</div>
          <div className="veil-soft flex rounded-full p-1 text-xs" role="tablist">
            {(['machine', 'tray', 'ac'] as const).map((v) => (
              <button key={v} role="tab" aria-selected={view === v} onClick={() => setView(v)} data-testid={`tab-${v}`} className={cn('rounded-full px-3 py-1.5', view === v ? 'bg-[hsl(38_50%_92%)] text-[hsl(232_45%_10%)]' : 'opacity-80')}>{t(v === 'machine' ? 'check.machine' : v === 'tray' ? 'check.tray' : 'check.ac')}</button>
            ))}
          </div>
        </div>
        {view === 'machine' ? (
          <div className="grid gap-6 lg:grid-cols-[1fr_260px]">
            <Suspense fallback={<Skel className="h-[280px]" />}><MonthlyChart months={y.awg.months} unit={t('check.perUnitDay')} rated={rated} /></Suspense>
            <div className="grid content-start gap-5">
              <Stat label={t('check.yearAvg')} value={f.n(avg.mid)} unit={t('check.perUnitDay')} prov="modelled" sub={rng(avg)} testId="text-awg-avg" />
              <Stat label={`${t('check.worst')} · ${monthName(worst.month, locale)}`} value={f.n(worst.p90.mid)} unit={t('check.perUnitDay')} prov="modelled" sub={rng(worst.p90)} />
              <Stat label={`${t('check.best')} · ${monthName(best.month, locale)}`} value={f.n(best.p50.mid)} unit={t('check.perUnitDay')} prov="modelled" sub={rng(best.p50)} />
            </div>
          </div>
        ) : view === 'ac' ? <AcView y={y} /> : (
          <div className="grid gap-6 lg:grid-cols-[1fr_260px]">
            <Suspense fallback={<Skel className="h-[280px]" />}><MonthlyChart months={y.tray.months} scale={1000} unit={t('check.perTrayNight')} /></Suspense>
            <div className="grid content-start gap-5">
              <Stat label={t('check.yearAvg')} value={f.n(tAvg.mid * 1000)} unit={t('check.perTrayNight')} prov="modelled" sub={rng(tAvg, 1000)} />
              <Stat label={`${t('check.worst')} · ${monthName(tWorst.month, locale)}`} value={f.n(tWorst.p90.mid * 1000)} unit={t('check.perTrayNight')} prov="modelled" sub={rng(tWorst.p90, 1000)} />
              <Stat label={`${t('check.best')} · ${monthName(tBest.month, locale)}`} value={f.n(tBest.p50.mid * 1000)} unit={t('check.perTrayNight')} prov="modelled" sub={rng(tBest.p50, 1000)} />
              <p className="text-xs opacity-70">{t('check.trayNote')}</p>
            </div>
          </div>
        )}
        <div className="mt-4 flex flex-wrap items-center gap-4 text-xs opacity-80">
          <span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-sm bg-[hsl(36_90%_72%)]" />{t('check.p50')}</span>
          <span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-sm bg-[hsl(178_45%_62%)]" />{t('check.p90')}</span>
        </div>
        <p className="mt-4 text-xs opacity-60">{t('check.basis', { from: y.from, to: y.to })}</p>
      </Panel>

      <Panel delay={0.11} data-testid="panel-why">
        <div className="eyebrow mb-4">{t('why.title')}</div>
        <div className="grid gap-6 md:grid-cols-3">
          <div><div className="mb-1 font-display text-xl">{t('why.protect')}</div><p className="text-sm opacity-85">{t('why.protectText')}</p><p className="mt-2 flex items-center gap-2 text-xs opacity-70"><a href={GROUNDWATER_SOURCE.url} target="_blank" rel="noreferrer" className="underline decoration-dotted">{t('why.source')}</a><Badge kind="source" /></p></div>
          <div><div className="mb-1 font-display text-xl">{t('why.threat')}</div><p className="text-sm opacity-85">{t('why.threatText')}</p><p className="mt-2"><Badge kind="modelled" /></p></div>
          <div><div className="mb-1 font-display text-xl">{t('why.evidence')}</div><p className="text-sm opacity-85">{t('why.evidenceText')}</p><p className="mt-2 flex items-center gap-2"><Badge kind="modelled" /><Link href="/proof" className="text-xs underline decoration-dotted" data-testid="link-why-proof"><ShieldCheck className="me-1 inline h-3.5 w-3.5" />{t('why.toProof')}</Link></p></div>
        </div>
      </Panel>

      <Panel delay={0.14} className="grid gap-4 md:grid-cols-[1fr_auto] md:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-medium"><Gauge className="h-4 w-4 text-[hsl(178_45%_66%)]" />{t('check.correction')}</div>
          <p className="max-w-2xl text-sm opacity-85">{t('check.uncorrected')}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/measure" className={btn.ghost} data-testid="link-measure">{t('check.toMeasure')} <ArrowRight className="h-4 w-4 rtl:rotate-180" /></Link>
          <Link href="/tonight" className={btn.ghost} data-testid="link-tonight"><MoonStar className="h-4 w-4" />{t('check.toTonight')}</Link>
        </div>
      </Panel>
    </div>
  )
}

function AcView({ y }: { y: SiteYield }) {
  const { t, locale } = useI18n()
  const f = useFmt()
  const [ac, setAc] = useAcSetup()
  const c = y.condensate.schedules[ac.schedule]
  const k = ac.flowM3h / y.condensate.flowM3h
  const rng = (r: Range) => `\u2066${f.n(Math.min(r.low, r.mid, r.high) * k)}–${f.n(Math.max(r.low, r.mid, r.high) * k)}\u2069`
  const avg = { low: yearMean(c.months, 'low'), mid: yearMean(c.months, 'mid'), high: yearMean(c.months, 'high') }
  const best = bestMonth(c.months), worst = worstMonth(c.months)
  const awgAvg = yearMean(y.awg.months)
  return (
    <div className="space-y-5" data-testid="panel-ac">
      <div className="flex flex-wrap items-end gap-4">
        <label className="block text-xs opacity-90">{t('check.acFlow')}
          <input type="number" min={0} step={100} value={ac.flowM3h} onChange={(e) => setAc({ ...ac, flowM3h: Math.max(0, Number(e.target.value)) })} className={cn(btn.input, 'mt-1 w-40')} data-testid="input-ac-flow" />
        </label>
        <div className="veil-soft flex rounded-full p-1 text-xs" role="tablist">
          {(['allDay', 'day'] as const).map((sc) => (
            <button key={sc} role="tab" aria-selected={ac.schedule === sc} onClick={() => setAc({ ...ac, schedule: sc })} data-testid={`ac-schedule-${sc}`} className={cn('rounded-full px-3 py-1.5', ac.schedule === sc ? 'bg-[hsl(38_50%_92%)] text-[hsl(232_45%_10%)]' : 'opacity-80')}>{t(sc === 'allDay' ? 'check.acAllDay' : 'check.acDay')}</button>
          ))}
        </div>
      </div>
      <p className="text-xs opacity-70">{t('check.acFlowHint', { cfm: f.n(M3H_PER_CFM, 1) })}</p>
      <div className="grid gap-6 lg:grid-cols-[1fr_260px]">
        <Suspense fallback={<Skel className="h-[280px]" />}><MonthlyChart months={c.months} scale={k} unit={t('check.perBuildingDay')} /></Suspense>
        <div className="grid content-start gap-5">
          <Stat label={t('check.yearAvg')} value={f.n(avg.mid * k)} unit={t('check.perBuildingDay')} prov="modelled" sub={rng(avg)} testId="text-ac-avg" />
          <Stat label={`${t('check.acPeak')} · ${monthName(best.month, locale)}`} value={f.n(best.p50.mid * k)} unit={t('check.perBuildingDay')} prov="modelled" sub={rng(best.p50)} />
          <Stat label={`${t('check.worst')} · ${monthName(worst.month, locale)}`} value={f.n(worst.p90.mid * k)} unit={t('check.perBuildingDay')} prov="modelled" sub={rng(worst.p90)} />
          {awgAvg > 0 && <p className="num text-xs opacity-80">{t('check.acVsMachine', { n: f.n((avg.mid * k) / awgAvg, 1) })} <Badge kind="modelled" /></p>}
        </div>
      </div>
      <p className="text-xs opacity-70">{t('check.acNote', { on: f.n(y.condensate.coolingOnC) })} <a href={CONDENSATE_SOURCE.url} target="_blank" rel="noreferrer" className="underline decoration-dotted">{t('check.acMethod')}</a> <Badge kind="source" /></p>
      <p className="text-xs opacity-70">{t('check.acSplit')} <a href={SPLIT_UNIT_SOURCE.url} target="_blank" rel="noreferrer" className="underline decoration-dotted">{SPLIT_UNIT_SOURCE.label}</a> <Badge kind="source" /></p>
    </div>
  )
}
