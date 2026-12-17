import { useI18n } from '../i18n/I18n'
import { useSite } from '../lib/SiteContext'
import { useNight } from '../lib/useNight'
import { OPEN_METEO_URL } from '../lib/weather'
import { PageHeader } from '../design/PageHeader'
import { Figure } from '../design/Figure'
import { Badge } from '../design/Badge'
import { lazy, Suspense } from 'react'
// Chart code (visx, d3) loads after the headline numbers
const UptakeChart = lazy(() => import('../design/UptakeChart').then((m) => ({ default: m.UptakeChart })))
import { PLAUSIBILITY_KG_PER_M2_NIGHT, SOURCES, TZ } from '../../model'

export default function Tonight() {
  const { t, lang, locale } = useI18n()
  const { site } = useSite()
  const state = useNight()
  const name = site.name[lang]
  const [before, after] = t('tonight.title', { site: '\u0000' }).split('\u0000')
  const date = new Date().toLocaleDateString(locale, { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long' })
  const hm = (d: Date) => d.toLocaleTimeString(locale, { timeZone: TZ, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })

  const header = <PageHeader eyebrow={date} title={<>{before}<em>{name}</em>{after}</>} />

  if (state.status === 'loading' || state.status === 'error' || state.status === 'nonight') {
    return (
      <>
        {header}
        <div aria-live="polite">
          {state.status === 'loading' && (
            <Figure label={t('tonight.expected')} value={null} unit={t('unit.g')} badge="modelled" water size="hero" emptyText={t('tonight.awaitingForecast', { site: name })} />
          )}
          {state.status === 'error' && (
            <div className="max-w-md">
              <p className="mb-4 text-lg">{t('tonight.forecastError')}</p>
              <button onClick={state.retry} className="rounded-full border border-ivory/40 px-5 py-2 hover:border-ivory">{t('tonight.retry')}</button>
            </div>
          )}
          {state.status === 'nonight' && <p className="text-lg">{t('tonight.noNight')}</p>}
        </div>
      </>
    )
  }
  if (state.status !== 'ready') return header
  const n = state.night
  const win = n.points.filter((p) => p.time >= n.uncover && p.time <= n.close)
  // Plot from two hours before uncovering until one hour after closing; after that the tray is shut
  const chartPoints = n.points.filter((p) => +p.time >= +n.uncover - 2 * 3600000 && +p.time <= +n.close + 3600000)
  const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length)
  const reasons = n.reasons.map((r) => t(`reason.${r}`)).join(t('reason.sep'))

  return (
    <>
      {header}
      <section className="grid gap-x-16 gap-y-12 md:grid-cols-[1.3fr_1fr]" aria-live="polite">
        <Figure
          label={t('tonight.expected')} value={n.grams.mid} unit={t('unit.g')} badge="modelled" water size="hero"
          range={[n.grams.low, n.grams.high]}
          badgeNote={n.extrapolated ? t('flag.extrapolated') : undefined}
        />
        <div className="grid content-start gap-10">
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2"><span className="eyebrow">{t('tonight.verdict')}</span><Badge kind="modelled" /></div>
            <p className="display text-5xl">{t(`verdict.${n.verdict}`)}</p>
            <p className="text-ivory-dim">{reasons}</p>
          </div>
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2"><span className="eyebrow">{t('tonight.window')}</span><Badge kind="modelled" /></div>
            <p className="display tabular text-3xl">{t('tonight.windowValue', { from: hm(n.uncover), to: hm(n.close) })}</p>
          </div>
        </div>
      </section>

      {(n.implausible || n.extrapolated || n.filledHours > 0) && (
        <ul className="mt-10 grid max-w-2xl gap-2 border-s-2 border-horizon/70 ps-4 text-sm text-ivory-dim">
          {n.implausible && (
            <li>{t('flag.implausible', { cap: PLAUSIBILITY_KG_PER_M2_NIGHT })} <Badge kind="source" href={SOURCES.reviewPMC13521032.url} /></li>
          )}
          {n.extrapolated && <li>{t('flag.extrapolated')}</li>}
          {n.filledHours > 0 && <li>{t('flag.filled', { n: n.filledHours })}</li>}
        </ul>
      )}

      <section className="mt-16">
        <div className="mb-4 flex items-center gap-2"><h2 className="eyebrow">{t('tonight.curve')}</h2><Badge kind="modelled" /></div>
        <Suspense fallback={<div style={{ height: 260 }} />}><UptakeChart points={chartPoints} windowStart={n.uncover} windowEnd={n.close} /></Suspense>
      </section>

      <section className="mt-16">
        <div className="mb-6 flex flex-wrap items-center gap-2">
          <h2 className="eyebrow">{t('tonight.weather')}</h2>
          <Badge kind="source" href={OPEN_METEO_URL} note={t('tonight.openMeteo')} />
        </div>
        <dl className="grid grid-cols-2 gap-x-8 gap-y-6 md:grid-cols-4">
          {([
            [t('tonight.minTemp'), Math.min(...win.map((p) => p.temp)), t('unit.c')],
            [t('tonight.maxRh'), Math.max(...win.map((p) => p.rh)), t('unit.pct')],
            [t('tonight.wind'), mean(win.map((p) => p.wind)), t('unit.kmh')],
            [t('tonight.cloud'), mean(win.map((p) => p.cloud)), t('unit.pct')],
          ] as const).map(([label, v, unit]) => (
            <div key={label}>
              <dt className="eyebrow mb-1">{label}</dt>
              <dd className="display tabular text-3xl">{Math.round(v)}<span className="ms-1 text-base text-ivory-dim">{unit}</span></dd>
            </div>
          ))}
        </dl>
      </section>
    </>
  )
}
