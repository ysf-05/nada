import { useI18n } from '../i18n/I18n'
import { PageHeader } from '../design/PageHeader'

export default function Method() {
  const { t } = useI18n()
  return <PageHeader eyebrow={t('method.eyebrow')} title={t('method.title')} />
}
