import { lazy, Suspense, useMemo } from 'react'
import { Link } from 'wouter'
import { motion } from 'framer-motion'
import { ArrowRight, Droplets, Thermometer, Wind, Cloud } from 'lucide-react'
import { useI18n } from '@/i18n/I18n'
import { useSite } from '@/lib/SiteContext'
import { useNight } from '@/lib/useNight'
import { OPEN_METEO_URL } from '@/lib/weather'
import { PLAUSIBILITY_KG_PER_M2_NIGHT, type NightForecast } from '@/model'
import { Badge, ErrorBox, Flag, Panel, Skel, useFmt } from '@/components/thamad/bits'
import { ChartLegend } from '@/components/thamad/ChartLegend'
import { TrayArt } from '@/components/thamad/TrayArt'
import { PHASES, useSky } from '@/components/sky/Sky'
import { PHASE_ICON } from '@/components/thamad/Shell'
import { cn } from '@/lib/utils'

// The chart library is the heaviest part of the app, so it loads in its own chunk,
// starting as soon as this page does, alongside the forecast request.
const chartChunk = import('@/components/thamad/UptakeChart')
const UptakeChart = lazy(() => chartChunk.then((m) => ({ default: m.UptakeChart })))

const VERDICT_TONE = { good: 'hsl(168 72% 74%)', fair: 'hsl(40 92% 74%)', poor: 'hsl(6 82% 74%)' }

export default function Tonight() {
  const state = useNight()
  const { t, lang } = useI18n()
  const { site } = useSite()
  const name = site.name[lang]
  return (
    <div>
      {state.status === 'loading' && <Loading name={name} />}
      {state.status === 'error' && <ErrorBox text={t('tonight.forecastError')} retry={state.retry} label={t('tonight.retry')} />}
      {state.status === 'nonight' && <ErrorBox text={t('tonight.noNight')} />}
      {state.status === 'ready' && <Ready night={state.night} name={name} />}
    </div>
  )
}

function Loading({ name }: { name: string }) {
  const { t } = useI18n()
  return (
    <div className="min-h-[60vh] flex flex-col justify-end gap-6" data-testid="status-loading">
      <div className="eyebrow">{t('tonight.loading')}</div>
      <h1 className="font-display text-5xl md:text-7xl opacity-80">{t('tonight.title', { site: name })}</h1>
      <p className="text-sm opacity-70">{t('tonight.awaitingForecast', { site: name })}</p>
      <div className="grid gap-4 md:grid-cols-3"><Skel className="h-28" /><Skel className="h-28" /><Skel className="h-28" /></div>
    </div>
  )
}

function Ready({ night, name }: { night: NightForecast; name: string }) {
  const { t } = useI18n()
  const f = useFmt()
  const w = useMemo(() => {
    const i0 = night.points.findIndex((p) => +p.time === +night.uncover)
    const i1 = night.points.findIndex((p) => +p.time === +night.close)
    const win = night.points.slice(Math.max(0, i0), i1 + 1)
    const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length)
    return {
      minT: Math.min(...win.map((p) => p.temp)), maxRh: Math.max(...win.map((p) => p.rh)),
      wind: avg(win.map((p) => p.wind)), cloud: avg(win.map((p) => p.cloud)),
    }
  }, [night])
  const reasons = night.reasons.map((r) => t(`reason.${r}` as 'reason.humid')).join(t('reason.sep'))
  return (
    <div className="space-y-6 md:space-y-8">
      {/* Hero */}
      <section className="text-sky min-h-[62vh] flex flex-col justify-end pb-4">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="eyebrow mb-4">
          {t('tonight.eyebrow')} · {f.day(night.uncover)}
        </motion.div>
        <motion.h1 initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, delay: 0.05 }} className="font-display text-[2.6rem] font-medium leading-[0.98] md:text-7xl max-w-4xl text-[hsl(38_55%_97%)]">
          {t('tonight.title', { site: name })}
        </motion.h1>
        <div className="mt-10 grid gap-8 md:grid-cols-[1.3fr_1fr_1fr] md:items-center">
          <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, delay: 0.08 }}>
            <div className="mb-2 flex items-center gap-2 text-xs font-medium text-[hsl(38_48%_95%/.95)]">{t('tonight.expected')} <Badge kind="modelled" /></div>
            <div className="num font-display font-medium leading-none text-[6.5rem] md:text-[9rem] text-[hsl(38_55%_97%)]" data-testid="text-grams-mid">
              {f.n(night.grams.mid)}<span className="ms-2 font-sans text-2xl font-medium text-[hsl(38_45%_94%/.9)]">{t('unit.g')}</span>
            </div>
            <div className="num mt-2 text-sm font-medium text-[hsl(38_45%_94%/.92)]" data-testid="text-grams-range">{t('tonight.range', { low: f.n(night.grams.low), high: f.n(night.grams.high), unit: t('unit.g') })}</div>
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, delay: 0.14 }} className="border-s border-[hsl(38_45%_92%/.3)] ps-5">
            <div className="mb-2 flex items-center gap-2 text-xs font-medium text-[hsl(38_48%_95%/.95)]">{t('tonight.verdict')} <Badge kind="modelled" /></div>
            <div className="font-display text-5xl font-semibold" style={{ color: VERDICT_TONE[night.verdict] }} data-testid="text-verdict">{t(`verdict.${night.verdict}`)}</div>
            <div className="mt-1 text-sm font-medium text-[hsl(38_45%_95%/.94)] first-letter:uppercase">{reasons}</div>
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, delay: 0.2 }} className="border-s border-[hsl(38_45%_92%/.3)] ps-5">
            <div className="mb-2 flex items-center gap-2 text-xs font-medium text-[hsl(38_48%_95%/.95)]">{t('tonight.window')} <Badge kind="modelled" /></div>
            <div className="num font-display text-5xl font-medium text-[hsl(38_55%_97%)]" data-testid="text-window">{f.time(night.uncover)}<span className="mx-2 opacity-75">→</span>{f.time(night.close)}</div>
          </motion.div>
        </div>
        {(night.implausible || night.extrapolated || night.filledHours > 0) && (
          <div className="mt-8 grid gap-2 md:grid-cols-3">
            {night.implausible && <Flag>{t('flag.implausible', { cap: PLAUSIBILITY_KG_PER_M2_NIGHT })}</Flag>}
            {night.extrapolated && <Flag>{t('flag.extrapolated')}</Flag>}
            {night.filledHours > 0 && <Flag>{t('flag.filled', { n: night.filledHours })}</Flag>}
          </div>
        )}
      </section>

      <PhaseStrip night={night} />

      <Panel delay={0.1}>
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="eyebrow mb-2">{t('tonight.curve')}</div>
            <div className="flex items-center gap-2 text-xs opacity-70">{t('chart.grams')} <Badge kind="modelled" /></div>
          </div>
          <ChartLegend />
        </div>
        <Suspense fallback={<div style={{ height: 320 }} />}>
          <UptakeChart night={night} height={320} />
        </Suspense>
      </Panel>

      <Panel delay={0.15}>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <div className="eyebrow">{t('tonight.weather')}</div>
          <a href={OPEN_METEO_URL} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-xs opacity-70 hover:opacity-100" data-testid="link-openmeteo">{t('tonight.openMeteo')} <Badge kind="source" /></a>
        </div>
        <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
          {[
            { icon: Thermometer, label: t('tonight.minTemp'), v: f.n(w.minT, 1), u: t('unit.c') },
            { icon: Droplets, label: t('tonight.maxRh'), v: f.n(w.maxRh), u: t('unit.pct') },
            { icon: Wind, label: t('tonight.wind'), v: f.n(w.wind, 1), u: t('unit.kmh') },
            { icon: Cloud, label: t('tonight.cloud'), v: f.n(w.cloud), u: t('unit.pct') },
          ].map((m, i) => (
            <div key={i} data-testid={`stat-weather-${i}`}>
              <m.icon className="mb-3 h-4 w-4 text-[hsl(178_45%_70%)]" />
              <div className="num font-display text-4xl">{m.v}<span className="ms-1 font-sans text-sm opacity-60">{m.u}</span></div>
              <div className="mt-1 text-xs opacity-65">{m.label}</div>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  )
}

function PhaseStrip({ night }: { night: NightForecast }) {
  const { t } = useI18n()
  const f = useFmt()
  const { phase, setOverride } = useSky()
  const times = { sunset: night.uncover, night: null, sunrise: night.close, day: night.collect }
  return (
    <Panel className="overflow-hidden !p-0">
      <div className="grid md:grid-cols-[1fr_1.1fr]">
        <div className="p-6 md:p-8 flex flex-col justify-between gap-8">
          <div>
            <div className="eyebrow mb-3">{t('tonight.phases')}</div>
            <h2 className="font-display text-4xl md:text-5xl leading-tight">{t('tonight.walk')}</h2>
            <p className="mt-2 text-sm opacity-70">{t('tonight.walkHint')}</p>
          </div>
          <div className="grid grid-cols-2 min-[390px]:grid-cols-4 gap-1.5">
            {PHASES.map((p) => {
              const Icon = PHASE_ICON[p]
              const d = times[p]
              return (
                <button key={p} onClick={() => setOverride(p)} data-testid={`button-preview-${p}`} className={cn('rounded-2xl border px-2 py-3 text-start transition-all', phase === p ? 'border-[hsl(38_50%_92%/.7)] bg-[hsl(38_50%_92%/.12)]' : 'border-[hsl(38_40%_90%/.1)] hover:border-[hsl(38_40%_90%/.3)]')}>
                  <Icon className="mb-2 h-4 w-4 text-[hsl(36_85%_72%)]" />
                  <div className="text-xs font-medium">{t(`sky.${p}` as 'sky.day')}</div>
                  <div className="num text-[11px] opacity-60">{d ? f.time(d) : '·'}</div>
                </button>
              )
            })}
          </div>
          <Link href="/coach" className="inline-flex w-fit items-center gap-2 rounded-full bg-[hsl(28_88%_66%)] px-6 py-3 text-sm font-semibold text-[hsl(232_45%_10%)] transition-transform hover:-translate-y-0.5" data-testid="link-open-coach">
            {t('nav.coach')} <ArrowRight className="h-4 w-4 rtl:rotate-180" />
          </Link>
        </div>
        <div className="relative min-h-[240px] bg-[radial-gradient(ellipse_at_50%_80%,hsl(36_60%_60%/.12),transparent_70%)] flex items-center justify-center p-4">
          <TrayArt phase={phase} className="w-full max-w-[440px]" />
        </div>
      </div>
    </Panel>
  )
}
