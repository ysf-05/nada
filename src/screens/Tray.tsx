import { useI18n } from '../i18n/I18n'
import { PageHeader } from '../design/PageHeader'
import { Figure } from '../design/Figure'

export default function Tray() {
  const { t } = useI18n()
  return (
    <>
      <PageHeader eyebrow={t('tray.eyebrow')} title={t('tray.title')} />
      <Figure label={t('tray.captured')} value={null} unit={t('unit.g')} badge="measured" water size="hero" emptyText={t('tray.awaiting')} />
      <p className="mt-4 max-w-md text-ivory-dim">{t('tray.awaitingHint')}</p>
    </>
  )
}
