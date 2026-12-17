import { useState } from 'react'
import { useI18n } from '../i18n/I18n'
import { useSite } from '../lib/SiteContext'
import { useNight } from '../lib/useNight'
import { buildIcs, downloadText, scheduleReminders, type Reminder } from '../lib/reminders'
import { PageHeader } from '../design/PageHeader'
import { Badge } from '../design/Badge'
import { Figure } from '../design/Figure'
import { ForecastGate } from '../design/ForecastGate'
import { RELEASE_SUN_HOURS, TZ } from '../../model'

export default function Coach() {
  const { t, lang, locale } = useI18n()
  const { site } = useSite()
  const state = useNight()
  const [notify, setNotify] = useState<'idle' | 'on' | 'denied'>('idle')
  const header = <PageHeader eyebrow={t('coach.eyebrow')} title={t('coach.title')} />
  if (state.status !== 'ready') return <>{header}{state.status !== 'ok' && <ForecastGate state={state} />}</>

  const n = state.night
  const hm = (d: Date) => d.toLocaleTimeString(locale, { timeZone: TZ, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
  const at = (d: Date) => n.points.find((p) => +p.time === +d)
  const rhUncover = Math.round(at(n.uncover)?.rh ?? 0)
  const closedBySun = (at(n.close)?.sunElevation ?? -90) > 0
  const ml = { low: n.litres.low * 1000, mid: n.litres.mid * 1000, high: n.litres.high * 1000 }
  const now = Date.now()

  const steps = [
    { key: 'uncover', title: t('coach.uncover'), time: n.uncover, why: t('coach.uncoverWhy', { rh: rhUncover }) },
    { key: 'close', title: t('coach.close'), time: n.close, why: closedBySun ? t('coach.closeWhySun') : t('coach.closeWhyPeak') },
    { key: 'collect', title: t('coach.collect'), time: n.collect, why: n.collect ? t('coach.collectWhy', { h: RELEASE_SUN_HOURS }) : t('coach.noSun') },
  ] as const
  const nextIdx = steps.findIndex((s) => s.time && +s.time > now)

  const reminders: Reminder[] = steps
    .filter((s) => s.time)
    .map((s) => ({ at: s.time as Date, title: `Nada: ${s.title}`, body: `${hm(s.time as Date)}. ${s.why}` }))

  return (
    <>
      {header}
      <p className="-mt-8 mb-12 max-w-xl text-ivory-dim md:-mt-10">{t('coach.timesNote', { site: site.name[lang] })}</p>
      <ol className="relative max-w-2xl">
        {steps.map((s, i) => {
          const past = s.time ? +s.time <= now : false
          const isNext = i === nextIdx
          return (
            <li key={s.key} className="relative grid grid-cols-[1.25rem_1fr] gap-x-5 pb-14 last:pb-0">
              {i < steps.length - 1 && <span className="absolute start-[0.56rem] top-5 bottom-0 w-px bg-ivory/20" aria-hidden="true" />}
              <span
                aria-hidden="true"
                className={`relative mt-2.5 h-3 w-3 justify-self-center rounded-full ${isNext ? 'bg-horizon ring-4 ring-horizon/25' : past ? 'bg-ivory/40' : 'border border-ivory/60'}`}
              />
              <div className={past && !isNext ? 'opacity-60' : ''}>
                <div className="mb-1 flex flex-wrap items-center gap-2">
                  <span className="display tabular text-4xl">{s.time ? hm(s.time) : t('empty.dash')}</span>
                  <Badge kind="modelled" />
                  {isNext && <span className="eyebrow text-horizon">{t('coach.next')}</span>}
                  {past && !isNext && <span className="eyebrow">{t('coach.done')}</span>}
                </div>
                <h2 className="display mb-2 text-2xl md:text-3xl">{s.title}</h2>
                <p className="max-w-lg text-ivory-dim">{s.why}</p>
                {s.key === 'close' && (
                  <div className="mt-6">
                    <Figure label={t('coach.captured')} value={n.grams.mid} unit={t('unit.g')} badge="modelled" water range={[n.grams.low, n.grams.high]} />
                  </div>
                )}
                {s.key === 'collect' && s.time && (
                  <div className="mt-6">
                    <Figure label={t('coach.liquid')} value={ml.mid} unit={t('unit.ml')} badge="modelled" water range={[ml.low, ml.high]} badgeNote={t('coach.liquidNote')} />
                    <p className="mt-2 text-sm text-ivory-dim">{t('coach.liquidNote')}</p>
                  </div>
                )}
              </div>
            </li>
          )
        })}
      </ol>

      <div className="mt-14 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={async () => setNotify((await scheduleReminders(reminders)) === 'granted' ? 'on' : 'denied')}
          className="rounded-full bg-ivory px-5 py-2.5 font-semibold text-navy hover:bg-white"
        >
          {t('coach.notify')}
        </button>
        <button
          type="button"
          onClick={() => downloadText('nada-tonight.ics', buildIcs(reminders), 'text/calendar')}
          className="rounded-full border border-ivory/40 px-5 py-2.5 hover:border-ivory"
        >
          {t('coach.calendar')}
        </button>
      </div>
      <p className="mt-3 text-sm text-ivory-dim" role="status">
        {notify === 'on' ? t('coach.notifyOn') : notify === 'denied' ? t('coach.notifyDenied') : t('coach.notifyHint')}
      </p>
    </>
  )
}
