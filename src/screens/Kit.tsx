import { useMemo, useState } from 'react'
import { useI18n } from '../i18n/I18n'
import { useSite } from '../lib/SiteContext'
import { useForecast } from '../lib/weather'
import { loadTray } from '../lib/trayConfig'
import { PageHeader } from '../design/PageHeader'
import { Figure } from '../design/Figure'
import { Badge } from '../design/Badge'
import { ForecastGate } from '../design/ForecastGate'
import { DRINKING_L_PER_PERSON_DAY, WHO_GDWQ, forecastNights, sizeKit } from '../../model'

type Use = 'drinking' | 'custom'

export default function Kit() {
  const { t, lang, locale } = useI18n()
  const { site } = useSite()
  const fc = useForecast(site.lat, site.lon)
  const [use, setUse] = useState<Use>('drinking')
  const [people, setPeople] = useState(4)
  const [perDay, setPerDay] = useState(5)
  const [nights, setNights] = useState(7)
  const tray = loadTray()

  const hourKey = Math.floor(Date.now() / 3600000)
  const perNight = useMemo(
    () => (fc.status === 'ok' ? forecastNights(fc.weather, site, new Date(hourKey * 3600000), tray).map((n) => n.litres) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [fc, site, hourKey, tray.dryGelGrams, tray.areaM2],
  )
  const dailyNeed = use === 'drinking' ? people * DRINKING_L_PER_PERSON_DAY : perDay
  const need = dailyNeed * nights
  const kit = sizeKit(need, nights, perNight)
  const fmt = (x: number) => x.toLocaleString(locale, { maximumFractionDigits: 0 })

  const field = 'w-full rounded-md border border-ivory/25 bg-navy/50 px-3 py-2.5 text-lg text-ivory tabular focus:border-ivory'
  const num = (v: string, min = 0) => Math.max(min, Number.isFinite(+v) ? +v : 0)

  return (
    <>
      <PageHeader eyebrow={t('kit.eyebrow')} title={t('kit.title')} />
      <div className="grid gap-16 md:grid-cols-[1fr_1.2fr]">
        <form className="grid content-start gap-7" onSubmit={(e) => e.preventDefault()}>
          <fieldset className="grid gap-3">
            <legend className="eyebrow mb-3">{t('kit.use')}</legend>
            <div className="flex flex-wrap gap-2">
              {(['drinking', 'custom'] as const).map((u) => (
                <label key={u} className={`cursor-pointer rounded-full border px-4 py-2 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-horizon ${use === u ? 'border-ivory bg-ivory text-navy' : 'border-ivory/30 hover:border-ivory/60'}`}>
                  <input type="radio" name="use" value={u} checked={use === u} onChange={() => setUse(u)} className="sr-only" />
                  {t(u === 'drinking' ? 'kit.drinking' : 'kit.custom')}
                </label>
              ))}
            </div>
          </fieldset>
          {use === 'drinking' ? (
            <label className="grid gap-2">
              <span className="eyebrow">{t('kit.people')}</span>
              <input className={field} type="number" min={1} value={people} inputMode="numeric" onChange={(e) => setPeople(num(e.target.value, 1))} />
              <span className="flex flex-wrap items-center gap-2 text-sm text-ivory-dim">
                {DRINKING_L_PER_PERSON_DAY} {t('kit.perPerson')} {t('kit.whoNote')} <Badge kind="source" href={WHO_GDWQ.url} note={WHO_GDWQ.label} />
              </span>
            </label>
          ) : (
            <label className="grid gap-2">
              <span className="eyebrow">{t('kit.perDay')}</span>
              <input className={field} type="number" min={0} step={0.5} value={perDay} inputMode="decimal" onChange={(e) => setPerDay(num(e.target.value))} />
            </label>
          )}
          <label className="grid gap-2">
            <span className="eyebrow">{t('kit.nights')}</span>
            <input className={field} type="number" min={1} max={365} value={nights} inputMode="numeric" onChange={(e) => setNights(num(e.target.value, 1))} />
          </label>
          {use === 'drinking' && (
            <Figure label={t('kit.needTotal')} value={need} unit={t('unit.L')} badge="source" badgeHref={WHO_GDWQ.url} badgeNote={WHO_GDWQ.label} size="sm" water />
          )}
        </form>

        <div className="grid content-start gap-12" aria-live="polite">
          {fc.status !== 'ok' ? (
            <ForecastGate state={fc} />
          ) : !kit ? (
            <p className="text-lg text-ivory-dim">{need > 0 ? t('kit.zero') : t('kit.none')}</p>
          ) : !Number.isFinite(kit.trays.mid) ? (
            <p className="text-lg">{t('kit.zero')}</p>
          ) : (
            <>
              <div>
                <Figure label={t('kit.trays')} value={kit.trays.mid} unit={t('kit.trayUnit')} badge="modelled" size="hero" />
                <p className="tabular mt-1 text-sm text-ivory-dim">
                  {t('kit.rangeTrays', { low: fmt(kit.trays.low), high: Number.isFinite(kit.trays.high) ? fmt(kit.trays.high) : '∞' })}
                </p>
              </div>
              <Figure label={t('kit.litres')} value={kit.litres.mid} unit={t('unit.L')} badge="modelled" water range={[kit.litres.low, kit.litres.high]} digits={1} />
              <Figure label={t('kit.perTrayNight')} value={kit.perTrayNight.mid * 1000} unit={t('unit.ml')} badge="modelled" water range={[kit.perTrayNight.low * 1000, kit.perTrayNight.high * 1000]} size="sm" />
              <p className="max-w-md text-sm text-ivory-dim">
                {t('kit.basis', { n: kit.forecastNightsUsed, site: site.name[lang], gel: tray.dryGelGrams })}{' '}
                {nights > kit.forecastNightsUsed && t('kit.basisShort', { n: kit.forecastNightsUsed })}
              </p>
            </>
          )}
        </div>
      </div>
    </>
  )
}
