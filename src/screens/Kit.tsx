import { useI18n } from '../i18n/I18n'
import { PageHeader } from '../design/PageHeader'
import { Figure } from '../design/Figure'

export default function Kit() {
  const { t } = useI18n()
  const field = 'w-full rounded-md border border-ivory/25 bg-navy/40 px-3 py-2.5 text-lg text-ivory tabular'
  return (
    <>
      <PageHeader eyebrow={t('kit.eyebrow')} title={t('kit.title')} />
      <div className="grid gap-16 md:grid-cols-2">
        <form className="grid content-start gap-6" onSubmit={(e) => e.preventDefault()}>
          <label className="grid gap-2"><span className="eyebrow">{t('kit.people')}</span><input className={field} type="number" min={1} defaultValue={4} inputMode="numeric" /></label>
          <label className="grid gap-2"><span className="eyebrow">{t('kit.nights')}</span><input className={field} type="number" min={1} defaultValue={7} inputMode="numeric" /></label>
        </form>
        <div className="grid content-start gap-10">
          <Figure label={t('kit.trays')} value={null} unit="" badge="modelled" />
          <Figure label={t('kit.litres')} value={null} unit={t('unit.L')} badge="modelled" water />
        </div>
      </div>
    </>
  )
}
