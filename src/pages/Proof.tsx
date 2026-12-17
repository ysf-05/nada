import { ExternalLink } from 'lucide-react'
import { useI18n } from '@/i18n/I18n'
import { SITES } from '@/lib/sites'
import { useProof, type Proof as ProofData } from '@/lib/yieldData'
import { Badge, ErrorBox, PageHead, Panel, Skel, useFmt } from '@/components/thamad/bits'
import { cn } from '@/lib/utils'

const REPO = 'https://github.com/ysf-05/thamad/blob/main/'

export default function Proof() {
  const { t } = useI18n()
  const p = useProof()
  return (
    <div>
      <PageHead eyebrow={t('proof.eyebrow')} title={t('proof.title')}>
        <a href={`${REPO}docs/proof/RULES.md`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 underline decoration-dotted" data-testid="link-rules">{t('proof.rules')} <ExternalLink className="h-3.5 w-3.5" /></a>
      </PageHead>
      {p.status === 'loading' && <div className="space-y-3"><p className="text-xs opacity-70">{t('proof.loading')}</p><Skel className="h-80" /></div>}
      {p.status === 'error' && <ErrorBox text={t('proof.error')} />}
      {p.status === 'ok' && <Ready p={p.data} />}
    </div>
  )
}

function Ready({ p }: { p: ProofData }) {
  const { t, lang } = useI18n()
  const f = useFmt()
  const siteName = (id: string) => SITES.find((s) => s.climateId === id)?.name[lang] ?? id
  const pct = (x: number | null) => (x === null ? '—' : `${f.n(x * 100, x > 0 && x < 0.01 ? 1 : 0)}%`)
  const sites = [...p.sites].sort((a, b) => a.testShareOfRated - b.testShareOfRated)
  return (
    <div className="space-y-6">
      <Panel>
        <h2 className="font-display text-2xl md:text-3xl">{t('proof.t1', { need: p.needLPerDay, tank: p.tankLitres })}</h2>
        <p className="mt-2 text-xs opacity-70">{t('proof.t1sub', { train: p.train, test: p.test })} <Badge kind="modelled" /></p>
        <div className="mt-5 overflow-x-auto">
          <table className="num w-full min-w-[760px] text-sm" data-testid="table-test1">
            <thead><tr className="text-xs opacity-70">
              <th className="py-2 text-start font-medium">{t('proof.site')}</th>
              <th className="py-2 text-end font-medium">{t('proof.share')}</th>
              {(['brochure', 'average', 'p90', 'storage'] as const).map((k) => <th key={k} className="py-2 text-end font-medium">{t(`plan.${k}` as 'plan.p90')}<div className="font-normal opacity-80">{t('plan.machines')} · {t('plan.empty')}</div></th>)}
            </tr></thead>
            <tbody>{sites.map((s) => (
              <tr key={s.site} className="border-t border-[hsl(38_40%_90%/.08)]">
                <td className="py-2">{siteName(s.site)}</td>
                <td className="py-2 text-end">{pct(s.testShareOfRated)}</td>
                {s.plans.map((pl) => (
                  <td key={pl.name} className={cn('py-2 text-end', pl.tankEmptyDays === null ? 'opacity-60' : pl.tankEmptyDays > 0 ? 'text-[hsl(6_82%_78%)]' : 'text-[hsl(166_68%_78%)]')}>
                    {pl.units === null ? t('proof.none') : `${pl.units} · ${pct(pl.tankEmptyDays)}`}
                  </td>
                ))}
              </tr>
            ))}</tbody>
          </table>
        </div>
      </Panel>
      <Panel delay={0.08}>
        <h2 className="font-display text-2xl md:text-3xl">{t('proof.t2')}</h2>
        <p className="mt-2 text-xs opacity-70">{t('proof.t2sub')} <Badge kind="modelled" /></p>
        <div className="mt-5 overflow-x-auto">
          <table className="num w-full min-w-[560px] text-sm" data-testid="table-test2">
            <thead><tr className="text-xs opacity-70"><th className="py-2 text-start font-medium">{t('proof.site')}</th><th className="py-2 text-end font-medium">{t('proof.nights')}</th><th className="py-2 text-end font-medium">{t('proof.medianGain')}</th><th className="py-2 text-end font-medium">{t('proof.totalGain')}</th><th className="py-2 text-end font-medium">{t('proof.bestGain')}</th></tr></thead>
            <tbody>{sites.map((s) => (
              <tr key={s.site} className="border-t border-[hsl(38_40%_90%/.08)]"><td className="py-2">{siteName(s.site)}</td><td className="py-2 text-end">{f.n(s.tray.nights)}</td><td className="py-2 text-end">{f.n(s.tray.perfectGainMedianPct, 1)}%</td><td className="py-2 text-end">{f.n(s.tray.totalGainPct, 1)}%</td><td className="py-2 text-end">{f.n(s.tray.bestTotalGainPct, 1)}%</td></tr>
            ))}</tbody>
          </table>
        </div>
      </Panel>
      <p className="text-xs opacity-70">{t('proof.limits')}</p>
    </div>
  )
}
