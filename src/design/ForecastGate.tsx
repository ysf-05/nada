import { useI18n } from '../i18n/I18n'
import { useSite } from '../lib/SiteContext'

type Gate = { status: 'loading' } | { status: 'error'; retry: () => void } | { status: 'nonight' }

/** Loading, error and no-coverage states shared by forecast screens. */
export function ForecastGate({ state }: { state: Gate }) {
  const { t, lang } = useI18n()
  const { site } = useSite()
  return (
    <div aria-live="polite" className="max-w-md">
      {state.status === 'loading' && <p className="text-lg text-ivory-dim">{t('tonight.awaitingForecast', { site: site.name[lang] })}</p>}
      {state.status === 'error' && (
        <>
          <p className="mb-4 text-lg">{t('tonight.forecastError')}</p>
          <button onClick={state.retry} className="rounded-full border border-ivory/40 px-5 py-2 hover:border-ivory">{t('tonight.retry')}</button>
        </>
      )}
      {state.status === 'nonight' && <p className="text-lg">{t('tonight.noNight')}</p>}
    </div>
  )
}
