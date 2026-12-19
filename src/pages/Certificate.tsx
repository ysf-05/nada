import { Printer } from 'lucide-react'
import { useI18n } from '@/i18n/I18n'
import { useSite } from '@/lib/SiteContext'
import { climateFor } from '@/lib/sites'
import { useAcSetup } from '@/lib/acSetup'
import { useSiteYield, worstMonth, yearMean, type MonthRow, type SiteYield } from '@/lib/yieldData'
import { AWG_SOURCE } from '@/model'
import { Badge, ErrorBox, PageHead, Panel, Skel, btn, useFmt } from '@/components/thamad/bits'
import { monthName } from '@/pages/SiteCheck'

export default function Certificate() {
  const { t, lang } = useI18n()
  const { site } = useSite()
  const y = useSiteYield(climateFor(site).id)
  const name = site.id === 'device' ? t('site.device') : site.name[lang]
  return (
    <div className="certificate">
      <PageHead eyebrow={t('cert.eyebrow')} title={t('cert.title', { site: name })} />
      {y.status === 'loading' && <Skel className="h-96" />}
      {y.status === 'error' && <ErrorBox text={t('check.error')} retry={() => location.reload()} label={t('tonight.retry')} />}
      {y.status === 'ok' && <Ready y={y.data} />}
    </div>
  )
}

function Ready({ y }: { y: SiteYield }) {
  const { t, locale } = useI18n()
  const f = useFmt()
  const rated = y.awg.ratedLPerDay
  const share = yearMean(y.awg.months) / rated
  const worst = worstMonth(y.awg.months)
  const days = y.awg.months.reduce((a, m) => a + m.days, 0)
  const [ac] = useAcSetup()
  const kwh = y.awg.energy.kwhPerL
  const table = (rows: MonthRow[], scale: number, dp: number, unit: string) => (
    <table className="num w-full text-sm">
      <thead><tr className="text-start text-xs opacity-70">
        <th className="py-1.5 text-start font-medium">{t('cert.month')}</th>
        <th className="py-1.5 text-end font-medium">{t('check.p50')}</th>
        <th className="py-1.5 text-end font-medium">{t('check.p90')}</th>
      </tr></thead>
      <tbody>{rows.map((m) => (
        <tr key={m.month} className="border-t border-[hsl(38_40%_90%/.08)]">
          <td className="py-1.5">{monthName(m.month, locale)}</td>
          <td className="py-1.5 text-end">{f.n(m.p50.mid * scale, dp)} <span className="opacity-55">({'\u2066'}{f.n(Math.min(m.p50.low, m.p50.mid, m.p50.high) * scale, dp)}–{f.n(Math.max(m.p50.low, m.p50.mid, m.p50.high) * scale, dp)}{'\u2069'})</span></td>
          <td className="py-1.5 text-end">{f.n(m.p90.mid * scale, dp)}</td>
        </tr>
      ))}</tbody>
      <tfoot><tr><td colSpan={3} className="pt-2 text-xs opacity-60">{unit}</td></tr></tfoot>
    </table>
  )
  return (
    <div className="space-y-6">
      <h2 className="hidden print:block text-xl">Thamad · {y.site} · {t('check.toCertificate')}</h2>
      <div className="no-print flex justify-end"><button onClick={() => window.print()} className={btn.primary} data-testid="button-print"><Printer className="h-4 w-4" />{t('cert.print')}</button></div>
      <Panel className="grid gap-6 md:grid-cols-4">
        <div><div className="eyebrow mb-1">{t('check.shareRated')}</div><div className="num font-display text-4xl">{f.n(share * 100)}%</div><Badge kind="modelled" /></div>
        <div><div className="eyebrow mb-1">{t('check.worst')}</div><div className="num font-display text-4xl">{f.n(worst.p90.mid)} <span className="text-base">{t('check.perUnitDay')}</span></div><span className="text-xs opacity-75">{monthName(worst.month, locale)} · </span><Badge kind="modelled" /></div>
        <div><div className="eyebrow mb-1">{t('cert.grid')}</div><div className="num text-lg">{f.n(y.grid.lat, 2)}° N, {f.n(y.grid.lon, 2)}° E</div><div className="eyebrow mb-1 mt-3">{t('cert.period')}</div><div className="num text-sm">{y.from} – {y.to} · {t('cert.days', { n: f.n(days) })}</div></div>
        <div><div className="eyebrow mb-1">{t('cert.status')}</div><div className="text-sm">{t('cert.statusUncorrected')}</div></div>
      </Panel>
      <div className="grid gap-6 md:grid-cols-2">
        <Panel><div className="mb-3 flex items-center gap-2 text-sm font-medium">{t('check.machine')} · {y.awg.unit} <Badge kind="modelled" /></div>{table(y.awg.months, 1, 0, `${t('check.perUnitDay')} · ${t('check.shareRatedSub', { unit: y.awg.unit, rated: f.n(rated) })}`)}<a href={AWG_SOURCE.url} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-2 text-xs underline decoration-dotted opacity-75">{AWG_SOURCE.label} <Badge kind="source" /></a></Panel>
        <Panel><div className="mb-3 flex items-center gap-2 text-sm font-medium">{t('check.tray')} <Badge kind="modelled" /></div>{table(y.tray.months, 1000, 0, `${t('check.perTrayNight')} · ${t('check.trayNote')}`)}</Panel>
        <Panel><div className="mb-3 flex items-center gap-2 text-sm font-medium">{t('check.ac')} <Badge kind="modelled" /></div>{table(y.condensate.schedules[ac.schedule].months, ac.flowM3h / y.condensate.flowM3h, 0, t('cert.acUnit', { flow: f.n(ac.flowM3h), hours: t(ac.schedule === 'allDay' ? 'check.acAllDay' : 'check.acDay') }))}</Panel>
        <Panel><div className="mb-3 flex items-center gap-2 text-sm font-medium">{t('cert.energy')} · {y.awg.unit} <Badge kind="modelled" /></div>
          <div className="num font-display text-4xl" data-testid="text-cert-kwh">{kwh === null ? '—' : f.n(kwh, 2)} <span className="text-base">{t('cert.kwhPerL')}</span></div>
          <p className="mt-3 text-xs opacity-70">{t('cert.energySub')}</p>
        </Panel>
      </div>
      <Panel>
        <div className="eyebrow mb-2">{t('cert.limits')}</div>
        <ul className="list-disc space-y-1 ps-5 text-sm opacity-85">
          <li>{t('cert.limit1')}</li><li>{t('cert.limit2')}</li><li>{t('cert.limit3')}</li><li>{t('cert.limit4')}</li>
        </ul>
        <p className="mt-4 text-xs opacity-60">{t('check.basis', { from: y.from, to: y.to })} {t('cert.issued', { date: new Date().toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' }) })}</p>
      </Panel>
    </div>
  )
}
