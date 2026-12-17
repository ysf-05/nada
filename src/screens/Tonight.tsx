import { useI18n } from '../i18n/I18n'
import { useSite } from '../lib/SiteContext'
import { PageHeader } from '../design/PageHeader'
import { Figure } from '../design/Figure'
import { Badge } from '../design/Badge'
import { TIMEZONE } from '../lib/sites'

export default function Tonight() {
  const { t, lang, locale } = useI18n()
  const { site } = useSite()
  const name = site.name[lang]
  const [before, after] = t('tonight.title', { site: '\u0000' }).split('\u0000')
  const date = new Date().toLocaleDateString(locale, { timeZone: TIMEZONE, weekday: 'long', day: 'numeric', month: 'long' })
  const waiting = t('tonight.awaitingForecast', { site: name })

  return (
    <>
      <PageHeader eyebrow={date} title={<>{before}<em>{name}</em>{after}</>} />
      <section className="grid gap-x-16 gap-y-12 md:grid-cols-[1.3fr_1fr]">
        <Figure label={t('tonight.expected')} value={null} unit={t('unit.g')} badge="modelled" water size="hero" emptyText={waiting} />
        <div className="grid content-start gap-10">
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2"><span className="eyebrow">{t('tonight.verdict')}</span><Badge kind="modelled" /></div>
            <p className="text-ivory-dim">{t('empty.dash')}</p>
          </div>
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2"><span className="eyebrow">{t('tonight.window')}</span><Badge kind="modelled" /></div>
            <p className="text-ivory-dim">{t('empty.dash')}</p>
          </div>
        </div>
      </section>
      <section className="mt-16">
        <div className="mb-4 flex items-center gap-2"><span className="eyebrow">{t('tonight.curve')}</span><Badge kind="modelled" /></div>
        <div className="h-56 border-s border-b border-ivory/20 md:h-72" />
      </section>
    </>
  )
}
