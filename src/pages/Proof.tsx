import rules from '../../docs/proof/RULES.md?url'
import siteResults from '../../docs/proof/reuse.csv?raw'
import exampleResults from '../../docs/proof/reuse.csv?url'
import { ExternalLink } from 'lucide-react'
import { useI18n } from '@/i18n/I18n'
import { SITES } from '@/lib/sites'
import { useProof, type Proof as ProofData } from '@/lib/yieldData'
import { Badge, ErrorBox, PageHead, Panel, Skel, useFmt } from '@/components/thamad/bits'
import { cn } from '@/lib/utils'

import station from '@/model/delma-check.json'

export default function Proof() {
  const { t } = useI18n()
  const p = useProof()
  return (
    <div>
      <PageHead eyebrow={t('proof.eyebrow')} title={t('proof.title')}>
        <a
          href={rules}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 underline decoration-dotted"
          data-testid="link-rules"
        >
          {t('proof.rules')} <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </PageHead>
      {p.status === 'loading' && (
        <div className="space-y-3">
          <p className="text-xs opacity-70">{t('proof.loading')}</p>
          <Skel className="h-80" />
        </div>
      )}
      {p.status === 'error' && <ErrorBox text={t('proof.error')} />}
      {p.status === 'ok' && <Ready p={p.data} />}
    </div>
  )
}

function Ready({ p }: { p: ProofData }) {
  const { t, lang } = useI18n()
  const f = useFmt()
  const siteName = (id: string) => SITES.find((s) => s.climateId === id)?.name[lang] ?? id
  const pct = (x: number | null) => (x === null ? '—' : `${f.n(x * 100, 1)}%`)
  const tr = (en: string, ar: string) => (lang === 'ar' ? ar : en)
  const [, , baseline, , remaining, direct] = siteResults
    .split('\n')
    .find((row) => row.startsWith('liwa-village,'))!
    .split(',')
    .map(Number)
  const sites = [...p.sites].sort((a, b) => a.testShareOfRated - b.testShareOfRated)
  return (
    <div className="space-y-6">
      <Panel>
        <div className="flex flex-wrap items-center gap-3">
          <div className="eyebrow">{tr('Delma Island · Weather check', 'جزيرة دلما · مراجعة الطقس')}</div>
          <Badge kind="modelled" />
        </div>
        <h2 className="font-display text-3xl mt-3">
          {tr(
            'The grid overestimates AC output at Delma in this sample',
            'تقدير الشبكة أعلى من تقدير المحطة في هذه العينة',
          )}
        </h2>
        <p className="text-sm mt-2">
          {tr(
            'We ran the same 1,000 m³/h AC model twice, changing only the weather input. We matched hourly airport reports to ERA5 from 30 January to 14 July 2019.',
            'شغّلنا نفس نموذج التكييف بتدفق 1,000 م³/ساعة مع تغيير مصدر الطقس فقط، وطابقنا تقارير المطار مع ERA5 من 30 يناير إلى 14 يوليو 2019.',
          )}
        </p>
        <div className="my-5 grid grid-cols-2 gap-4 sm:grid-cols-4 num">
          {[
            [tr('Matched hours', 'ساعات متطابقة'), f.n(station.hours)],
            ['ERA5', f.n(station.gridLPH, 2)],
            ['NOAA · OMDL', f.n(station.stationLPH, 2)],
            [tr('Mean absolute gap', 'متوسط الفرق المطلق'), f.n(station.outputMAE, 2)],
          ].map(([k, v], i) => (
            <div key={k}>
              <div className="text-xs">{k}</div>
              <div className="text-2xl mt-1 text-teal-100">
                {v} {i > 0 && <small className="text-sm">{tr('L/h', 'لتر/س')}</small>}
              </div>
            </div>
          ))}
        </div>
        <p className="text-sm text-white/85">
          {tr(
            'Both yields are estimates. The station measured weather only. This partial year cannot establish actual drain flow or correct other sites. Check a local meter before investing.',
            'كلا الإنتاجين تقديري. قاست المحطة الطقس فقط. لا تكفي هذه الفترة لتحديد التصريف الفعلي أو تصحيح المواقع الأخرى. تحقق من عدّاد محلي قبل الاستثمار.',
          )}
        </p>
        <a href={station.source} className="mt-3 inline-block text-xs underline">
          NOAA Global Hourly · CSV
        </a>
      </Panel>
      <Panel>
        <div className="flex flex-wrap gap-3 items-center">
          <div className="eyebrow">{tr('Liwa Village · Well demand', 'قرية ليوا · طلب مياه البئر')}</div>
          <Badge kind="modelled" />
        </div>
        <h2 className="font-display text-3xl mt-3">
          {tr('What does a 200 L tank add?', 'ماذا يضيف خزان 200 لتر؟')}
        </h2>
        <p className="mt-2 text-sm">
          {tr(
            'Fixed example across 6,178 days. The line needs 100 L/day. Ventilation supplies 1,000 m³/h of outdoor air all day and the system collects 80% of condensate.',
            'مثال ثابت على مدى 6,178 يومًا. الطلب 100 لتر يوميًا مع تدفق هواء خارجي 1,000 م³/ساعة طوال اليوم واسترداد 80% من مياه التكثيف.',
          )}
        </p>
        <div className="my-4 space-y-3 num">
          {[
            [tr('Well only', 'البئر وحده'), baseline],
            [tr('Direct reuse', 'استخدام مباشر'), baseline - direct],
            [tr('Reuse with storage', 'استرداد مع تخزين'), remaining],
          ].map(([label, v]) => (
            <div key={label}>
              <div className="mb-1 flex flex-wrap justify-between gap-2 text-sm">
                <span>{label}</span>
                <b>
                  {f.n(Number(v))} {tr('L/year from well', 'لتر سنويًا من البئر')}
                </b>
              </div>
              <div className="h-2 rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-orange-200"
                  style={{ width: (Number(v) * 100) / baseline + '%' }}
                />
              </div>
            </div>
          ))}
        </div>
        <p className="mb-3 text-sm text-white/85">
          {tr(
            'Storage displaces another 1,356 L/year in this simulation. Only a meter check can show whether pumping actually fell.',
            'يستبدل التخزين 1,356 لترًا إضافيًا سنويًا في المحاكاة. نحتاج قراءات العدّاد للتحقق من انخفاض الضخ الفعلي.',
          )}
        </p>
        <a href={exampleResults} download="thamad-nine-sites.csv" className="text-xs underline">
          {tr('Download the nine-site comparison', 'تنزيل مقارنة المواقع التسعة')} · CSV
        </a>
      </Panel>
      <Panel>
        <h2 className="font-display text-2xl md:text-3xl">
          {t('proof.t1', { need: p.needLPerDay, tank: p.tankLitres })}
        </h2>
        <p className="mt-2 text-xs opacity-70">
          {t('proof.t1sub', { train: p.train, test: p.test })} <Badge kind="modelled" />
        </p>
        <p className="mt-2 text-xs text-teal-100 lg:hidden">
          {tr('Scroll sideways for more columns.', 'مرّر أفقيًا لعرض المزيد من الأعمدة.')}
        </p>
        <div className="mt-5 overflow-x-auto" tabIndex={0}>
          <table className="num w-full min-w-[760px] text-sm" data-testid="table-test1">
            <thead>
              <tr className="text-xs opacity-70">
                <th className="py-2 text-start font-medium">{t('proof.site')}</th>
                <th className="py-2 text-end font-medium">{t('proof.share')}</th>
                {(['brochure', 'average', 'p90', 'storage'] as const).map((k) => (
                  <th key={k} className="py-2 text-end font-medium">
                    {t(`plan.${k}` as 'plan.p90')}
                    <div className="font-normal opacity-80">
                      {t('plan.machines')} · {t('plan.empty')}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sites.map((s) => (
                <tr key={s.site} className="border-t border-[hsl(38_40%_90%/.08)]">
                  <td className="py-2">{siteName(s.site)}</td>
                  <td className="py-2 text-end">{pct(s.testShareOfRated)}</td>
                  {s.plans.map((pl) => (
                    <td
                      key={pl.name}
                      className={cn(
                        'py-2 text-end',
                        pl.tankEmptyDays === null
                          ? 'opacity-60'
                          : pl.tankEmptyDays > 0
                            ? 'text-[hsl(6_82%_78%)]'
                            : 'text-[hsl(166_68%_78%)]',
                      )}
                    >
                      {pl.units === null ? t('proof.none') : `${pl.units} · ${pct(pl.tankEmptyDays)}`}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
      <Panel delay={0.08}>
        <h2 className="font-display text-2xl md:text-3xl">{t('proof.t2')}</h2>
        <p className="mt-2 text-xs opacity-70">
          {t('proof.t2sub')} <Badge kind="modelled" />
        </p>
        <p className="mt-2 text-xs text-teal-100 lg:hidden">
          {tr('Scroll sideways for more columns.', 'مرّر أفقيًا لعرض المزيد من الأعمدة.')}
        </p>
        <div className="mt-5 overflow-x-auto" tabIndex={0}>
          <table className="num w-full min-w-[560px] text-sm" data-testid="table-test2">
            <thead>
              <tr className="text-xs opacity-70">
                <th className="py-2 text-start font-medium">{t('proof.site')}</th>
                <th className="py-2 text-end font-medium">{t('proof.nights')}</th>
                <th className="py-2 text-end font-medium">{t('proof.medianGain')}</th>
                <th className="py-2 text-end font-medium">{t('proof.totalGain')}</th>
                <th className="py-2 text-end font-medium">{t('proof.bestGain')}</th>
              </tr>
            </thead>
            <tbody>
              {sites.map((s) => (
                <tr key={s.site} className="border-t border-[hsl(38_40%_90%/.08)]">
                  <td className="py-2">{siteName(s.site)}</td>
                  <td className="py-2 text-end">{f.n(s.tray.nights)}</td>
                  <td className="py-2 text-end">{f.n(s.tray.perfectGainMedianPct, 1)}%</td>
                  <td className="py-2 text-end">{f.n(s.tray.totalGainPct, 1)}%</td>
                  <td className="py-2 text-end">{f.n(s.tray.bestTotalGainPct, 1)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
      <p className="text-xs opacity-70">{t('proof.limits')}</p>
    </div>
  )
}
