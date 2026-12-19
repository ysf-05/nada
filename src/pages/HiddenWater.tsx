import { useMemo } from 'react'
import { Link } from 'wouter'
import { useSite } from '@/lib/SiteContext'
import NumberField from '@/components/thamad/NumberField'
import { ArrowRight, Package } from 'lucide-react'
import { useI18n } from '@/i18n/I18n'
import { SITES } from '@/lib/sites'
import { MONTH_DAYS, useHiddenWater, type HiddenWater as HW } from '@/lib/yieldData'
import { M3H_PER_CFM, useAcSetup } from '@/lib/acSetup'
import { CONDENSATE_SOURCE } from '@/model'
import { Badge, ErrorBox, PageHead, Panel, Skel, btn, useFmt } from '@/components/thamad/bits'
import { monthName } from '@/pages/SiteCheck'
import { cn } from '@/lib/utils'

export default function HiddenWater() {
  const { t } = useI18n()
  const d = useHiddenWater()
  return (
    <div>
      <PageHead eyebrow={t('hidden.eyebrow')} title={t('hidden.title')} />
      {d.status === 'loading' && <Skel className="h-96" />}
      {d.status === 'error' && <ErrorBox text={t('check.error')} retry={() => location.reload()} label={t('tonight.retry')} />}
      {d.status === 'ok' && <Ready d={d.data} />}
    </div>
  )
}

function Ready({ d }: { d: HW }) {
  const { t, lang, locale } = useI18n()
  const { setSiteId, site } = useSite()
  const f = useFmt()
  const [ac, setAc] = useAcSetup()
  const k = ac.flowM3h / d.flowM3h
  const name = (id: string) => SITES.find((s) => s.climateId === id)?.name[lang] ?? id

  const rows = useMemo(() => d.sites.map((s) => {
    const m = s.schedules[ac.schedule]
    const yr = (key: 'low' | 'mid' | 'high') => m.reduce((a, x, i) => a + x.mean[key] * MONTH_DAYS[i], 0) * k / 1000
    const year = { low: yr('low'), mid: yr('mid'), high: yr('high') }
    const peak = m.reduce((a, x) => (x.p50 > a.p50 ? x : a))
    const wetMonths = m.filter((x) => x.p50 * k >= 1).length
    const machineYear = s.awgMonthsMean.reduce((a, v, i) => a + v * MONTH_DAYS[i], 0) / 1000
    return { site: s.site, name: name(s.site), year, peak, wetMonths, machineYear, kwhAvoided: s.kwhPerL ? year.mid * 1000 * s.kwhPerL : null }
  }).sort((a, b) => b.year.mid - a.year.mid), [d, ac.schedule, k, lang]) // eslint-disable-line react-hooks/exhaustive-deps

  const lo = Math.min(...rows.map((r) => r.year.mid)), hi = Math.max(...rows.map((r) => r.year.mid))
  const max = Math.max(1,...rows.flatMap(x=>[x.year.high,x.machineYear]))
  const width = (v:number)=>v*100/max+'%'
  return (
    <div className="space-y-6">
      <Panel className="grid gap-5 items-center lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <div>
          <div className="mb-2 flex flex-wrap items-center gap-2 text-xs font-medium">{t('hidden.figureLabel', { flow: f.n(ac.flowM3h) })} <Badge kind="modelled" /></div>
          <div className="num font-display text-[clamp(2.5rem,6vw,5rem)] leading-tight" data-testid="text-hidden-range">{'\u2066'}{f.n(lo)}–{f.n(hi)}{'\u2069'}<span className="ms-3 text-3xl opacity-70">{t('unit.m3yr')}</span></div>
          <p className="mt-3 text-sm opacity-80">{t('hidden.figureSub', { n: f.n(rows.length), from: d.from.slice(0, 4), to: d.to.slice(0, 4) })}</p>
        </div>
        <div className="space-y-4">
          <NumberField label={t('check.acFlow')} id="input-hidden-flow" value={ac.flowM3h} onChange={flowM3h=>setAc({...ac,flowM3h})}/>
          <div className="veil-soft flex flex-wrap w-fit rounded-2xl p-1 text-xs" role="tablist">
            {(['allDay', 'day'] as const).map((sc) => (
              <button key={sc} role="tab" aria-selected={ac.schedule === sc} onClick={() => setAc({ ...ac, schedule: sc })} data-testid={`hidden-schedule-${sc}`} className={cn('rounded-full px-3 py-1.5', ac.schedule === sc ? 'bg-[hsl(38_50%_92%)] text-[hsl(232_45%_10%)]' : 'opacity-80')}>{t(sc === 'allDay' ? 'check.acAllDay' : 'check.acDay')}</button>
            ))}
          </div>
          <p className="text-xs opacity-70">{t('check.acFlowHint', { cfm: f.n(M3H_PER_CFM, 1) })}</p>
        </div>
      </Panel>

      <Panel delay={0.06}>
        <div className="mb-1 flex items-center gap-2 text-sm font-medium">{t('hidden.chartTitle')} <Badge kind="modelled" /></div>
        <p className="mb-4 text-xs opacity-70">{t('hidden.chartSub')}</p>
        <div className="mb-3 flex flex-wrap gap-x-5 gap-y-1 text-sm"><span className="text-teal-200">● {t('hidden.seriesAc')}</span><span className="text-orange-200">● {t('hidden.seriesMachine')}</span></div>
        <div data-testid="chart-hidden" className="site-bars num">
          {rows.map(r=><Link key={r.site} data-testid={'compare-'+r.site} href="/" onClick={()=>setSiteId(r.site)} data-active={site.climateId===r.site}>
            <span>{r.name} <ArrowRight size={13} className="inline rtl:rotate-180"/></span>
            <div aria-hidden>
              <i style={{width:width(r.year.mid)}}/>
              <em style={{insetInlineStart:width(r.year.low),width:width(r.year.high-r.year.low)}}/>
              <i style={{width:width(r.machineYear)}}/>
            </div>
            <div className="text-end"><div className="text-teal-200">{f.n(r.year.mid,1)}</div><div className="text-orange-200">{f.n(r.machineYear,1)}</div></div>
          </Link>)}
        </div>
        <p className="mt-4 text-sm">{lang==='ar'?'اختر موقعًا لحساب ما قد تستبدله من مياه البئر بعد الفاقد وحدود الطلب.':'Choose a site to see how much could replace well water after losses and demand limits.'}</p>
      </Panel>

      <Panel delay={0.1}>
        <div className="mb-4 flex items-center gap-2 text-sm font-medium">{t('hidden.tableTitle')} <Badge kind="modelled" /></div>
        <div className="overflow-x-auto">
          <table className="num w-full min-w-[720px] text-sm" data-testid="table-hidden">
            <thead><tr className="text-xs opacity-70">
              <th className="py-2 text-start font-medium">{t('proof.site')}</th>
              <th className="py-2 text-end font-medium">{t('hidden.colYear')}</th>
              <th className="py-2 text-end font-medium">{t('hidden.colPeak')}</th>
              <th className="py-2 text-end font-medium">{t('hidden.colMonths')}</th>
              <th className="py-2 text-end font-medium">{t('hidden.colVsMachine')}</th>
              <th className="py-2 text-end font-medium">{t('hidden.colKwh')}</th>
            </tr></thead>
            <tbody>{rows.map((r) => (
              <tr key={r.site} className="border-t border-[hsl(38_40%_90%/.08)]">
                <td className="py-2">{r.name}</td>
                <td className="py-2 text-end">{f.n(r.year.mid, r.year.mid < 10 ? 1 : 0)} <span className="opacity-55">({'\u2066'}{f.n(r.year.low, r.year.low < 10 ? 1 : 0)}–{f.n(r.year.high, r.year.high < 10 ? 1 : 0)}{'\u2069'})</span></td>
                <td className="py-2 text-end">{f.n(r.peak.p50 * k)} {t('unit.L')} <span className="opacity-55">· {monthName(r.peak.month, locale, 'short')}</span></td>
                <td className="py-2 text-end">{f.n(r.wetMonths)}</td>
                <td className="py-2 text-end">{r.machineYear > 0 ? `${f.n((r.year.mid / r.machineYear) * 100)}%` : '—'}</td>
                <td className="py-2 text-end">{r.kwhAvoided === null ? '—' : f.n(r.kwhAvoided)}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
        <p className="mt-4 text-xs opacity-70">{t('hidden.tableNote')}</p>
      </Panel>

      <Panel delay={0.14} className="grid gap-4 md:grid-cols-[1fr_auto] md:items-center">
        <div className="space-y-2 text-xs opacity-75">
          <p>{t('check.acNote', { on: f.n(d.coolingOnC) })} <a href={CONDENSATE_SOURCE.url} target="_blank" rel="noreferrer" className="underline decoration-dotted">{t('check.acMethod')}</a> <Badge kind="source" /></p>
          <p>{t('hidden.limits')}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/plan" className={btn.primary} data-testid="link-hidden-plan"><Package className="h-4 w-4" />{t('hidden.toPlan')}</Link>
          <Link href="/yield" className={btn.ghost}>{t('hidden.toSite')} <ArrowRight className="h-4 w-4 rtl:rotate-180" /></Link>
        </div>
      </Panel>
    </div>
  )
}
