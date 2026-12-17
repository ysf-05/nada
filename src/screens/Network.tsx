import { useI18n } from '../i18n/I18n'
import { PageHeader } from '../design/PageHeader'
import { Badge } from '../design/Badge'

export default function Network() {
  const { t } = useI18n()
  return (
    <>
      <PageHeader eyebrow={t('network.eyebrow')} title={t('network.title')} />
      <div className="mb-10 aspect-[16/9] max-h-[28rem] w-full rounded-sm border border-ivory/15 bg-navy/30" />
      <div className="overflow-x-auto">
        <table className="w-full min-w-[36rem] text-start text-sm">
          <thead className="text-ivory-dim">
            <tr className="border-b border-ivory/20">
              <th className="py-3 pe-4 text-start font-semibold">{t('network.col.tray')}</th>
              <th className="py-3 pe-4 text-start font-semibold"><span className="inline-flex items-center gap-2">{t('network.col.lastNight')} <Badge kind="measured" /></span></th>
              <th className="py-3 pe-4 text-start font-semibold">{t('network.col.fvm')}</th>
              <th className="py-3 text-start font-semibold"><span className="inline-flex items-center gap-2">{t('network.col.total')} <Badge kind="measured" /></span></th>
            </tr>
          </thead>
          <tbody>
            <tr><td colSpan={4} className="py-6 text-ivory-dim">{t('tray.awaiting')}</td></tr>
          </tbody>
        </table>
      </div>
    </>
  )
}
