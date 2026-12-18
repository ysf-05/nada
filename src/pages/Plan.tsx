import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { AirVent, Container, Cpu, Droplets, Grid3x3 } from 'lucide-react'
import { useI18n } from '@/i18n/I18n'
import { useSite } from '@/lib/SiteContext'
import { climateFor } from '@/lib/sites'
import { useSiteYield, worstMonth, yearMean, type SiteYield } from '@/lib/yieldData'
import { DESAL_SWRO, DRINKING_L_PER_PERSON_DAY, WHO_GDWQ, scorePlan, storageNeeded, unitsFor, waterBudget } from '@/model'
import { Badge, ErrorBox, PageHead, Panel, Skel, btn, useFmt } from '@/components/thamad/bits'
import { monthName } from '@/pages/SiteCheck'
import { cn } from '@/lib/utils'
import { M3H_PER_CFM, useAcSetup } from '@/lib/acSetup'

export default function Plan() {
  const { t, lang } = useI18n()
  const { site } = useSite()
  const y = useSiteYield(climateFor(site).id)
  const name = site.id === 'device' ? t('site.device') : site.name[lang]
  return (
    <div>
      <PageHead eyebrow={t('plan.eyebrow')} title={t('plan.title', { site: name })} />
      {y.status === 'loading' && <Skel className="h-96" />}
      {y.status === 'error' && <ErrorBox text={t('check.error')} retry={() => location.reload()} label={t('tonight.retry')} />}
      {y.status === 'ok' && <Ready y={y.data} />}
    </div>
  )
}

function Ready({ y }: { y: SiteYield }) {
  const { t, locale } = useI18n()
  const f = useFmt()
  const [people, setPeople] = useState(50)
  const [lpp, setLpp] = useState(DRINKING_L_PER_PERSON_DAY)
  const [tankDays, setTankDays] = useState(2)
  const [outage, setOutage] = useState(7)
  const need = people * lpp
  const tank = need * tankDays
  const [ac, setAc] = useAcSetup()
  const [useAc, setUseAc] = useState(false)
  const flow = useAc ? ac.flowM3h : 0
  const acData = y.condensate.schedules[ac.schedule]
  const k = flow / y.condensate.flowM3h
  // machine and AC water on the same days (days missing from either are left out)
  const { daily, acDaily } = useMemo(() => {
    const d: number[] = [], a: number[] = []
    y.awg.dailyMid.forEach((v, i) => {
      const c = acData.dailyMid[i]
      if (v !== null && c !== null && c !== undefined) { d.push(v); a.push(c * k) }
    })
    return { daily: d, acDaily: a }
  }, [y, acData, k])
  const acMean = yearMean(acData.months) * k
  const acWorst = acData.months.find((m) => m.month === worstMonth(y.awg.months).month)!.p90.mid * k
  const worst = worstMonth(y.awg.months)
  const tWorst = worstMonth(y.tray.months)

  const plans = useMemo(() => {
    // AC water is counted first: its average for the brochure and average plans, its bad-day value in
    // the machine's worst month for the P90 plan
    const mk = (key: 'brochure' | 'average' | 'p90', perUnit: number, fromAc: number) => {
      const rest = Math.max(0, need - fromAc)
      const units = rest === 0 ? 0 : unitsFor(rest, perUnit)
      return { key, units, score: Number.isFinite(units) && need > 0 ? scorePlan(daily, units, need, tank, acDaily) : null }
    }
    return [mk('brochure', y.awg.ratedLPerDay, acMean), mk('average', yearMean(y.awg.months), acMean), mk('p90', worst.p90.mid, acWorst)]
  }, [need, tank, daily, acDaily, y, worst, acMean, acWorst])

  const [picked, setPicked] = useState<'brochure' | 'average' | 'p90' | null>(null)
  const chosen = plans.find((p) => p.key === picked && p.score) ?? plans.find((p) => p.key === 'p90' && p.score) ?? plans.find((p) => p.key === 'average' && p.score) ?? null
  const budget = useMemo(() => chosen ? waterBudget(daily, chosen.units, need, tank, acDaily) : null, [chosen, daily, need, tank, acDaily])

  const combos = useMemo(() => [1, 2, 3, 5, 10, 20].map((u) => ({ units: u, litres: storageNeeded(daily, u, need, acDaily) })), [daily, acDaily, need])
  const trays = { low: unitsFor(need, tWorst.p90.high), mid: unitsFor(need, tWorst.p90.mid), high: unitsFor(need, tWorst.p90.low) }
  const pct = (x: number) => `${f.n(x * 100, x > 0 && x < 0.01 ? 1 : 0)}%`
  const field = (label: string, value: number, set: (n: number) => void, opts: { min?: number; step?: number; testId: string; suffix?: React.ReactNode }) => (
    <label className="block text-xs opacity-90">{label}
      <input type="number" min={opts.min ?? 0} step={opts.step ?? 1} value={value} onChange={(e) => set(Math.max(opts.min ?? 0, Number(e.target.value)))} className={cn(btn.input, 'mt-1')} data-testid={opts.testId} />
      {opts.suffix}
    </label>
  )

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[320px_1fr]">
      <Panel className="space-y-4 self-start">
        {field(t('plan.people'), people, setPeople, { min: 1, testId: 'input-people' })}
        {field(t('plan.perPerson'), lpp, setLpp, { step: 0.5, testId: 'input-lpp', suffix: <span className="mt-1 flex items-center gap-2 opacity-70"><a href={WHO_GDWQ.url} target="_blank" rel="noreferrer" className="underline decoration-dotted">{t('kit.whoNote')}</a><Badge kind="source" /></span> })}
        <div className="num flex items-center justify-between border-t border-[hsl(38_40%_90%/.1)] pt-4 text-sm"><span className="opacity-75">{t('plan.need')}</span><span className="font-display text-2xl">{f.n(need, 0)} {t('unit.L')}</span></div>
        {field(`${t('plan.tank')} (${t('unit.L')} = ${tankDays} × ${f.n(need)})`, tankDays, setTankDays, { min: 0, step: 0.5, testId: 'input-tank-days' })}
        {field(t('plan.outage'), outage, setOutage, { min: 1, testId: 'input-outage' })}
        <div className="space-y-3 border-t border-[hsl(38_40%_90%/.1)] pt-4">
          <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={useAc} onChange={(e) => setUseAc(e.target.checked)} data-testid="check-use-ac" /><AirVent className="h-4 w-4 text-[hsl(178_45%_66%)]" />{t('plan.acTitle')}</label>
          {useAc && (
            <>
              {field(t('check.acFlow'), ac.flowM3h, (n) => setAc({ ...ac, flowM3h: n }), { step: 100, testId: 'input-plan-ac-flow' })}
              <div className="veil-soft flex w-fit rounded-full p-1 text-xs" role="tablist">
                {(['allDay', 'day'] as const).map((sc) => (
                  <button key={sc} role="tab" aria-selected={ac.schedule === sc} onClick={() => setAc({ ...ac, schedule: sc })} className={cn('rounded-full px-3 py-1.5', ac.schedule === sc ? 'bg-[hsl(38_50%_92%)] text-[hsl(232_45%_10%)]' : 'opacity-80')}>{t(sc === 'allDay' ? 'check.acAllDay' : 'check.acDay')}</button>
                ))}
              </div>
              <p className="text-xs opacity-70">{t('check.acFlowHint', { cfm: f.n(M3H_PER_CFM, 1) })}</p>
              {need > 0 && <p className="num text-xs opacity-90" data-testid="text-ac-covers">{t('plan.acCovers', { pct: pct(Math.min(1, acMean / need)), worst: pct(Math.min(1, acWorst / need)) })} <Badge kind="modelled" /></p>}
              <p className="text-xs opacity-60">{t('plan.acSub')}</p>
            </>
          )}
        </div>
      </Panel>

      <div className="min-w-0 space-y-6">
        <Panel delay={0.05}>
          <div className="mb-4 flex items-center gap-2 text-sm font-medium"><Cpu className="h-4 w-4 text-[hsl(36_90%_72%)]" />{t('plan.machinesTitle')} · {y.awg.unit}<Badge kind="modelled" /></div>
          <div className="grid gap-3 md:grid-cols-3">
            {plans.map((p) => {
              const safe = p.score && p.score.tankEmptyDays === 0
              return (
                <motion.button type="button" key={p.key} layout onClick={() => p.score && setPicked(p.key)} aria-pressed={chosen?.key === p.key} className={cn('rounded-2xl border p-4 text-start', p.key === 'p90' ? 'border-[hsl(178_45%_62%/.55)] bg-[hsl(178_45%_62%/.07)]' : 'border-[hsl(38_40%_90%/.14)]', chosen?.key === p.key && 'ring-2 ring-[hsl(38_50%_92%/.7)]')} data-testid={`plan-${p.key}`}>
                  <div className="text-xs opacity-85">{t(`plan.${p.key}` as 'plan.p90')}</div>
                  {p.score ? (
                    <>
                      <div className="num mt-2 font-display text-5xl">{f.n(p.units)}<span className="ms-2 font-sans text-sm opacity-70">{t('plan.machines')}</span></div>
                      <div className="num mt-3 space-y-1 text-xs">
                        <div className="flex justify-between"><span className="opacity-75">{t('plan.short')}</span><span>{pct(p.score.shortDays)}</span></div>
                        <div className={cn('flex justify-between', safe ? 'text-[hsl(166_68%_78%)]' : 'text-[hsl(6_82%_78%)]')}><span className="opacity-90">{t('plan.empty')}</span><span>{pct(p.score.tankEmptyDays)}</span></div>
                      </div>
                    </>
                  ) : <p className="mt-3 text-sm opacity-80">{t('plan.none')}</p>}
                </motion.button>
              )
            })}
          </div>
          <p className="mt-4 text-xs opacity-65">{t('plan.over', { from: y.from, to: y.to })} {t('plan.pick')}</p>
        </Panel>

        {chosen && budget && <Impact y={y} planName={t(`plan.${chosen.key}` as 'plan.p90')} units={chosen.units} b={budget} />}

        <Panel delay={0.08}>
          <div className="mb-1 flex items-center gap-2 text-sm font-medium"><Container className="h-4 w-4 text-[hsl(36_90%_72%)]" />{t('plan.comboTitle')}<Badge kind="modelled" /></div>
          <p className="mb-4 text-xs opacity-70">{t('plan.comboSub', { from: y.from, to: y.to })}</p>
          <div className="overflow-x-auto">
            <table className="num w-full min-w-[420px] text-sm" data-testid="table-combo">
              <thead><tr className="text-xs opacity-70"><th className="py-1.5 text-start font-medium">{t('plan.machines')}</th><th className="py-1.5 text-end font-medium">{t('plan.tankNeeded')}</th><th className="py-1.5 text-end font-medium">{t('plan.tankDays')}</th></tr></thead>
              <tbody>{combos.map((c) => (
                <tr key={c.units} className="border-t border-[hsl(38_40%_90%/.08)]"><td className="py-1.5">{f.n(c.units)}</td><td className="py-1.5 text-end">{f.n(c.litres)} {t('unit.L')}</td><td className="py-1.5 text-end">{need > 0 ? f.n(c.litres / need, 1) : '—'}</td></tr>
              ))}</tbody>
            </table>
          </div>
        </Panel>

        <div className="grid gap-6 md:grid-cols-2">
          <Panel delay={0.1}>
            <div className="mb-3 flex items-center gap-2 text-sm font-medium"><Grid3x3 className="h-4 w-4 text-[hsl(36_90%_72%)]" />{t('plan.traysTitle')}<Badge kind="modelled" /></div>
            {Number.isFinite(trays.mid) ? (
              <>
                <div className="num font-display text-5xl" data-testid="text-trays">{f.n(trays.mid)}</div>
                <div className="num mt-1 text-xs opacity-75">{f.n(trays.low)}–{Number.isFinite(trays.high) ? f.n(trays.high) : '∞'} · {f.n(trays.mid * 0.04, 0)} m²</div>
                <p className="mt-3 text-xs opacity-70">{t('plan.traysSub', { month: monthName(tWorst.month, locale) })}</p>
              </>
            ) : <p className="text-sm opacity-80">{t('plan.traysNone')}</p>}
          </Panel>
          <Panel delay={0.14}>
            <div className="mb-3 flex items-center gap-2 text-sm font-medium"><Container className="h-4 w-4 text-[hsl(36_90%_72%)]" />{t('plan.tankTitle')}<Badge kind="modelled" /></div>
            <div className="num font-display text-5xl" data-testid="text-tank">{f.n(need * outage)}<span className="ms-2 font-sans text-sm opacity-70">{t('unit.L')}</span></div>
            <p className="mt-3 text-xs opacity-70">{t('plan.tankSub', { days: outage })}</p>
          </Panel>
        </div>
      </div>
    </div>
  )
}

function Impact({ y, planName, units, b }: { y: SiteYield; planName: string; units: number; b: ReturnType<typeof waterBudget> }) {
  const { t } = useI18n()
  const f = useFmt()
  const perYear = (litres: number) => (litres / b.days) * 365 / 1000
  const ac = perYear(b.fromExtra), mach = perYear(b.fromMachines), unmet = perYear(b.unmet)
  const total = ac + mach + unmet
  const kwhPerL = y.awg.energy.kwhPerL ?? 0
  const kwh = mach * 1000 * kwhPerL
  const delivered = ac + mach
  const perM3 = delivered > 0 ? kwh / delivered : 0
  const bar = [
    { k: 'ac', v: ac, c: 'bg-[hsl(178_45%_62%)]', label: t('plan.impactAc') },
    { k: 'mach', v: mach, c: 'bg-[hsl(36_90%_72%)]', label: t('plan.impactMachines', { n: f.n(units) }) },
    { k: 'unmet', v: unmet, c: 'bg-[hsl(6_70%_70%)]', label: t('plan.impactUnmet') },
  ]
  return (
    <Panel delay={0.06} data-testid="panel-impact">
      <div className="mb-1 flex items-center gap-2 text-sm font-medium"><Droplets className="h-4 w-4 text-[hsl(178_45%_66%)]" />{t('plan.impactTitle')}<Badge kind="modelled" /></div>
      <p className="mb-5 text-xs opacity-70">{t('plan.impactFor', { plan: planName })}</p>
      <div className="flex h-4 w-full overflow-hidden rounded-full bg-[hsl(38_40%_90%/.08)]" aria-hidden>
        {bar.map((x) => total > 0 && x.v > 0 && <div key={x.k} className={x.c} style={{ width: `${(x.v / total) * 100}%` }} />)}
      </div>
      <div className="num mt-4 grid gap-4 sm:grid-cols-3">
        {bar.map((x) => (
          <div key={x.k} data-testid={`impact-${x.k}`}>
            <div className="flex items-center gap-2 text-xs opacity-85"><span className={cn('h-2.5 w-2.5 rounded-sm', x.c)} />{x.label}</div>
            <div className="mt-1 font-display text-3xl">{f.n(x.v, x.v < 10 ? 1 : 0)}<span className="ms-1 font-sans text-sm opacity-70">{t('unit.m3yr')}</span></div>
          </div>
        ))}
      </div>
      <div className="num mt-6 grid gap-4 border-t border-[hsl(38_40%_90%/.1)] pt-5 sm:grid-cols-3">
        <div data-testid="impact-off">
          <div className="text-xs opacity-85">{t('plan.impactOff')}</div>
          <div className="mt-1 font-display text-3xl">{f.n(delivered, delivered < 10 ? 1 : 0)}<span className="ms-1 font-sans text-sm opacity-70">{t('unit.m3yr')}</span></div>
          <div className="text-xs opacity-70">{t('plan.impactFree', { pct: f.n(delivered > 0 ? (ac / delivered) * 100 : 0) })}</div>
        </div>
        <div data-testid="impact-energy">
          <div className="text-xs opacity-85">{t('plan.impactEnergy')}</div>
          <div className="mt-1 font-display text-3xl">{f.n(kwh)}<span className="ms-1 font-sans text-sm opacity-70">{t('unit.kwhyr')}</span></div>
          <div className="text-xs opacity-70">{t('plan.impactKwhPerL', { n: f.n(kwhPerL, 2) })}</div>
        </div>
        <div data-testid="impact-perm3">
          <div className="text-xs opacity-85">{t('plan.impactPerM3')}</div>
          <div className="mt-1 font-display text-3xl">{f.n(perM3)}<span className="ms-1 font-sans text-sm opacity-70">{t('unit.kwhm3')}</span></div>
          <div className="flex flex-wrap items-center gap-2 text-xs opacity-70">{t('plan.impactDesal', { n: f.n(DESAL_SWRO.kwhPerM3, 1) })} <a href={DESAL_SWRO.url} target="_blank" rel="noreferrer" className="underline decoration-dotted">{t('plan.impactDesalSrc')}</a><Badge kind="source" /></div>
        </div>
      </div>
      <p className="mt-5 text-xs opacity-60">{t('plan.impactNote', { kw: f.n(y.awg.energy.runKw, 1) })}</p>
    </Panel>
  )
}
