import { useI18n } from '@/i18n/I18n'

export function ChartLegend() {
  const { t } = useI18n()
  return (
    <div className="flex flex-wrap gap-x-5 gap-y-2 text-[11px] text-[hsl(38_25%_82%/.75)]">
      <span className="flex items-center gap-2"><span className="h-0.5 w-5 bg-[hsl(36_90%_74%)]" />{t('chart.mid')}</span>
      <span className="flex items-center gap-2"><span className="h-2.5 w-5 rounded-sm bg-[hsl(28_88%_66%/.35)]" />{t('chart.band')}</span>
      <span className="flex items-center gap-2"><span className="h-0 w-5 border-t border-dashed border-[hsl(178_45%_66%)]" />{t('chart.rh')}</span>
      <span className="flex items-center gap-2"><span className="h-2.5 w-5 rounded-sm border border-dashed border-[hsl(178_45%_62%/.5)] bg-[hsl(178_45%_62%/.1)]" />{t('chart.uncover')}</span>
    </div>
  )
}
