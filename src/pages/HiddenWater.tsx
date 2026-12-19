import { useMemo } from 'react'
import { Link } from 'wouter'
import { Bar, CartesianGrid, ComposedChart, ErrorBar, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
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
  const { t, lang, locale, dir } = useI18n()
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
  const tick = { fill: 'hsl(38 25% 85% / .65)', fontSize: 11 }
  const data = rows.map((r) => ({ name: r.name, ac: r.year.mid, err: [r.year.mid - r.year.low, r.year.high - r.year.mid] as [number, number], machine: r.machineYear }))

  return (
    <div className="space-y-6">
      <Panel className="grid gap-8 md:grid-cols-[1.2fr_1fr]">
        <div>
          <div className="mb-2 flex flex-wrap items-center gap-2 text-xs font-medium">{t('hidden.figureLabel', { flow: f.n(ac.flowM3h) })} <Badge kind="modelled" /></div>
          <div className="num font-display text-[4.5rem] leading-none md:text-[6.5rem]" data-testid="text-hidden-range">{'\u2066'}{f.n(lo)}–{f.n(hi)}{'\u2069'}<span className="ms-3 text-3xl opacity-70">{t('unit.m3yr')}</span></div>
          <p className="mt-3 text-sm opacity-80">{t('hidden.figureSub', { n: f.n(rows.length), from: d.from.slice(0, 4), to: d.to.slice(0, 4) })}</p>
        </div>
        <div className="space-y-4">
          <label className="block text-xs opacity-90">{t('check.acFlow')}
            <input type="number" min={0} step={100} value={ac.flowM3h} onChange={(e) => setAc({ ...ac, flowM3h: Math.max(0, Number(e.target.value)) })} className={cn(btn.input, 'mt-1')} data-testid="input-hidden-flow" />
          </label>
          <div className="veil-soft flex w-fit rounded-full p-1 text-xs" role="tablist">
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
        <div style={{ height: 320 }} dir="ltr" data-testid="chart-hidden">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={data} margin={{ top: 10, right: 6, left: -4, bottom: 0 }} barGap={2}>
              <CartesianGrid stroke="hsl(38 40% 90% / .06)" vertical={false} />
              <XAxis dataKey="name" tick={{ ...tick, fontSize: 10 }} axisLine={false} tickLine={false} reversed={dir === 'rtl'} interval={0} angle={-25} textAnchor="end" height={58} />
              <YAxis tick={tick} axisLine={false} tickLine={false} width={44} orientation={dir === 'rtl' ? 'right' : 'left'} />
              <Tooltip cursor={{ fill: 'hsl(38 45% 93% / .05)' }} contentStyle={{ background: 'hsl(232 40% 10%)', border: '1px solid hsl(38 40% 90% / .15)', borderRadius: 12, fontSize: 12 }} formatter={(v: number) => `${f.n(v)} ${t('unit.m3yr')}`} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="ac" name={t('hidden.seriesAc')} fill="hsl(178 45% 62%)" radius={[4, 4, 0, 0]}><ErrorBar dataKey="err" stroke="hsl(38 45% 93% / .7)" width={4} /></Bar>
              <Bar dataKey="machine" name={t('hidden.seriesMachine')} fill="hsl(36 90% 72% / .55)" radius={[4, 4, 0, 0]} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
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
          <Link href="/" className={btn.ghost}>{t('hidden.toSite')} <ArrowRight className="h-4 w-4 rtl:rotate-180" /></Link>
        </div>
      </Panel>
    </div>
  )
}
