import { useCallback, useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { BellRing, CalendarPlus, ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react'
import { useI18n } from '@/i18n/I18n'
import { useSite } from '@/lib/SiteContext'
import { useNight } from '@/lib/useNight'
import { buildIcs, downloadText, scheduleReminders, type Reminder } from '@/lib/reminders'
import { RELEASE_SUN_HOURS, type NightForecast } from '@/model'
import { Badge, ErrorBox, Panel, Skel, Stat, btn, useFmt } from '@/components/thamad/bits'
import { TrayArt } from '@/components/thamad/TrayArt'
import { PHASES, useSky } from '@/components/sky/Sky'
import { PHASE_ICON } from '@/components/thamad/Shell'
import { cn } from '@/lib/utils'

export default function Coach() {
  const state = useNight()
  const { t } = useI18n()
  if (state.status === 'loading') return <div className="space-y-4"><Skel className="h-16 w-2/3" /><Skel className="h-[50vh]" /></div>
  if (state.status === 'error') return <ErrorBox text={t('tonight.forecastError')} retry={state.retry} label={t('tonight.retry')} />
  if (state.status === 'nonight') return <ErrorBox text={t('tonight.noNight')} />
  if (state.status !== 'ready') return null
  return <Walk night={state.night} />
}

function Walk({ night }: { night: NightForecast }) {
  const { t, lang, dir } = useI18n()
  const { site } = useSite()
  const f = useFmt()
  const { setOverride } = useSky()
  const [step, setStep] = useState(0)
  const [notice, setNotice] = useState<string | null>(null)
  const phase = PHASES[step]

  useEffect(() => { setOverride(phase) }, [phase, setOverride])
  useEffect(() => () => setOverride(null), [setOverride])

  const go = useCallback((d: number) => setStep((s) => Math.max(0, Math.min(3, s + d))), [])
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const fwd = dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight'
      const back = dir === 'rtl' ? 'ArrowRight' : 'ArrowLeft'
      if (e.key === fwd) go(1)
      if (e.key === back) go(-1)
    }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [go, dir])

  const d = useMemo(() => {
    const i0 = night.points.findIndex((p) => +p.time === +night.uncover)
    const i1 = night.points.findIndex((p) => +p.time === +night.close)
    const win = night.points.slice(Math.max(0, i0), i1 + 1)
    const peak = win.reduce((m, p) => (p.rh > m.rh ? p : m), win[0] ?? night.points[0])
    const mid = night.points[Math.max(0, Math.floor((i0 + i1) / 2))]
    return { rhAtUncover: night.points[Math.max(0, i0)]?.rh ?? 0, peak, mid, closeIsSun: night.points[i1]?.sunElevation > 0 }
  }, [night])

  const reminders: Reminder[] = useMemo(() => {
    const body = (s: string) => t('coach.reminderBody', { step: s, site: site.name[lang] })
    const r: Reminder[] = [
      { at: night.uncover, title: t('coach.uncover'), body: body(t('coach.uncover')) },
      { at: night.close, title: t('coach.close'), body: body(t('coach.close')) },
    ]
    if (night.collect) r.push({ at: night.collect, title: t('coach.collect'), body: body(t('coach.collect')) })
    return r
  }, [night, t, site, lang])

  const remind = async () => {
    const p = await scheduleReminders(reminders)
    setNotice(p === 'granted' ? `${t('coach.notifyOn')}. ${t('coach.notifyHint')}` : t('coach.notifyDenied'))
  }

  const steps = [
    { title: t('coach.s1.title'), body: t('coach.s1.body'), why: t('coach.uncoverWhy', { rh: f.n(d.rhAtUncover) }), at: night.uncover,
      stats: <><Stat label={t('coach.uncover')} value={f.time(night.uncover)} prov="modelled" testId="text-uncover" /><Stat label={t('tray.rh')} value={f.n(d.rhAtUncover)} unit={t('unit.pct')} prov="source" sub="Open-Meteo" /></> },
    { title: t('coach.s2.title'), body: t('coach.s2.body'), why: null, at: d.mid?.time,
      stats: <><Stat label={t('coach.peakRh')} value={f.n(d.peak?.rh ?? 0)} unit={t('unit.pct')} prov="source" sub={`${f.time(d.peak?.time)} · Open-Meteo`} /><Stat label={t('coach.uptake')} value={f.n(d.mid?.mid ?? 0)} unit={t('unit.g')} prov="modelled" sub={`${f.n(d.mid?.low ?? 0)}–${f.n(d.mid?.high ?? 0)} · ${f.time(d.mid?.time)}`} /></> },
    { title: t('coach.s3.title'), body: t('coach.s3.body'), why: d.closeIsSun ? t('coach.closeWhySun') : t('coach.closeWhyPeak'), at: night.close,
      stats: <><Stat label={t('coach.close')} value={f.time(night.close)} prov="modelled" testId="text-close" /><Stat label={t('coach.captured')} value={f.n(night.grams.mid)} unit={t('unit.g')} prov="modelled" sub={`${f.n(night.grams.low)}–${f.n(night.grams.high)} ${t('unit.g')}`} /></> },
    { title: t('coach.s4.title'), body: t('coach.s4.body'), why: night.collect ? t('coach.collectWhy', { h: RELEASE_SUN_HOURS }) : t('coach.noSun'), at: night.collect,
      stats: <><Stat label={t('coach.collect')} value={f.time(night.collect)} prov="modelled" testId="text-collect" /><Stat label={t('coach.liquid')} value={f.n(night.litres.mid * 1000)} unit={t('unit.ml')} prov="modelled" sub={`${f.n(night.litres.low * 1000)}–${f.n(night.litres.high * 1000)} ${t('unit.ml')} · ${t('coach.liquidNote')}`} /></> },
  ]
  const s = steps[step]
  const Icon = PHASE_ICON[phase]

  return (
    <div className="text-sky flex min-h-[calc(100dvh-10rem)] flex-col">
      <div className="eyebrow mb-3">{t('coach.eyebrow')} · {site.name[lang]}</div>
      {/* timeline */}
      <div className="relative mb-8 grid grid-cols-4 gap-2">
        {PHASES.map((p, i) => {
          const PI = PHASE_ICON[p]
          return (
            <button key={p} onClick={() => setStep(i)} data-testid={`button-step-${p}`} className="group text-start">
              <div className="relative h-[3px] overflow-hidden rounded-full bg-[hsl(38_40%_90%/.22)]">
                <motion.div className="absolute inset-y-0 start-0 bg-[hsl(36_85%_72%)]" animate={{ width: i <= step ? '100%' : '0%' }} transition={{ duration: 0.6 }} />
              </div>
              <div className={cn('mt-2 flex items-center gap-1.5 text-xs font-medium transition-opacity', i === step ? 'opacity-100' : 'opacity-70 group-hover:opacity-95')}>
                <PI className="h-3.5 w-3.5" /><span className="hidden sm:inline">{t(`sky.${p}` as 'sky.day')}</span>
              </div>
            </button>
          )
        })}
      </div>

      <div className="mt-4 md:mt-6 grid flex-1 items-start gap-8 lg:grid-cols-[1.05fr_1fr] lg:gap-12">
        <div className="flex min-h-[360px] flex-col justify-between">
          <AnimatePresence mode="wait">
            <motion.div key={step} initial={{ opacity: 0, y: 20, filter: 'blur(6px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} exit={{ opacity: 0, y: -14, filter: 'blur(6px)' }} transition={{ duration: 0.55, ease: [0.2, 0.7, 0.2, 1] }}>
              <div className="mb-3 flex items-center gap-3 text-sm font-medium text-[hsl(38_50%_95%/.95)]">
                <Icon className="h-4 w-4 text-[hsl(36_85%_72%)]" /> {t('coach.step', { n: step + 1 })}
                {s.at && <span className="num">· {f.time(s.at)}</span>}
              </div>
              <h1 className="font-display text-5xl font-medium leading-[1] md:text-7xl text-[hsl(38_55%_97%)]" data-testid="text-step-title">{s.title}</h1>
              <p className="mt-4 max-w-md text-lg font-medium leading-relaxed text-[hsl(38_48%_95%/.95)]">{s.body}</p>
              {s.why && <p className="mt-2.5 max-w-md text-sm font-medium text-[hsl(38_42%_92%/.88)]">{s.why}</p>}
              <div className="mt-7 grid max-w-md grid-cols-2 gap-6">{s.stats}</div>
            </motion.div>
          </AnimatePresence>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <button onClick={() => go(-1)} disabled={step === 0} className={btn.ghost} data-testid="button-prev">
              <ChevronLeft className="h-4 w-4 rtl:rotate-180" /> {t('coach.prev')}
            </button>
            {step < 3 ? (
              <button onClick={() => go(1)} className={btn.primary} data-testid="button-next">
                {t('coach.next')} <ChevronRight className="h-4 w-4 rtl:rotate-180" />
              </button>
            ) : (
              <button onClick={() => setStep(0)} className={btn.primary} data-testid="button-restart"><RotateCcw className="h-4 w-4" /> {t('coach.restart')}</button>
            )}
            <span className="hidden md:inline text-xs font-medium text-[hsl(38_42%_92%/.85)] ms-2">{t('coach.keys')}</span>
          </div>
        </div>
        <div className="relative pt-3 lg:pt-5">
          {/* Snug, ultra-translucent glass pane hugging the full-size tray */}
          <div className="relative mx-auto w-full max-w-[464px] overflow-hidden rounded-[24px] border border-[hsl(38_48%_92%/.14)] bg-[hsl(232_42%_8%/.16)] px-3 pb-2 pt-3 backdrop-blur-[4px] shadow-[0_20px_48px_-22px_rgba(4,6,16,0.5),inset_0_1px_0_0_hsl(38_60%_95%/.14)]">
            {/* Phase-reactive subtle studio backlight */}
            <div
              className="pointer-events-none absolute -top-10 left-1/2 h-40 w-64 -translate-x-1/2 rounded-full blur-3xl transition-colors duration-[1500ms]"
              style={{
                backgroundColor:
                  phase === 'sunset' ? 'hsl(26 90% 62% / 0.13)'
                  : phase === 'night' ? 'hsl(182 65% 60% / 0.12)'
                  : phase === 'sunrise' ? 'hsl(346 80% 70% / 0.13)'
                  : 'hsl(42 90% 68% / 0.13)',
              }}
            />
            <TrayArt
              phase={phase}
              className="relative mx-auto w-full max-w-[440px] drop-shadow-[0_12px_20px_rgba(4,6,16,0.48)]"
            />
          </div>
        </div>
      </div>

      <Panel className="mt-10" delay={0.2}>
        <div className="flex flex-wrap items-center gap-3">
          <button onClick={() => void remind()} className={btn.ghost} data-testid="button-remind"><BellRing className="h-4 w-4" /> {t('coach.notify')}</button>
          <button onClick={() => downloadText('thamad-tonight.ics', buildIcs(reminders), 'text/calendar')} className={btn.ghost} data-testid="button-calendar">
            <CalendarPlus className="h-4 w-4" /> {t('coach.calendar')}
          </button>
          <span className="flex items-center gap-2 text-xs opacity-60">{t('coach.timesNote', { site: site.name[lang] })} <Badge kind="modelled" /></span>
        </div>
        {notice && <p className="mt-3 text-xs text-[hsl(170_55%_74%)]" data-testid="text-notice">{notice}</p>}
      </Panel>
    </div>
  )
}
