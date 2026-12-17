import { useI18n } from '../i18n/I18n'
import { PageHeader } from '../design/PageHeader'
import { Badge } from '../design/Badge'

export default function Coach() {
  const { t } = useI18n()
  const steps = [t('coach.uncover'), t('coach.close'), t('coach.collect')]
  return (
    <>
      <PageHeader eyebrow={t('coach.eyebrow')} title={t('coach.title')} />
      <ol className="relative max-w-xl border-s border-ivory/20">
        {steps.map((s, i) => (
          <li key={s} className="relative ps-8 pb-12 last:pb-0">
            <span className="absolute -start-[5px] top-2 h-2.5 w-2.5 rounded-full bg-horizon" />
            <div className="mb-1 flex items-center gap-2">
              <span className="eyebrow tabular">{t('empty.dash')}</span>
              <Badge kind="modelled" />
            </div>
            <p className="display text-3xl">{s}</p>
            <span className="sr-only">{i + 1}</span>
          </li>
        ))}
      </ol>
    </>
  )
}
