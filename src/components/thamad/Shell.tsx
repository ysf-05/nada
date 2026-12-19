import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useLocation } from 'wouter'

import {
  ScanEye,
  X,
  ChevronDown,
  Map,
  ShieldCheck,
  Languages,
  LocateFixed,
  MoonStar,
  Sun,
  Sunrise,
  Sunset,
  Droplets,
  ClipboardList,
} from 'lucide-react'
import { useI18n } from '@/i18n/I18n'
import { useSite } from '@/lib/SiteContext'
import { SITES } from '@/lib/sites'
import { PHASES, SkyBackdrop, useSky, type Phase } from '@/components/sky/Sky'
import { LOGO_PALETTES, ThamadLogo } from '@/components/thamad/ThamadLogo'
import { cn } from '@/lib/utils'

const NAV = [
  ['/', 'Plan', 'خطتي', Droplets],
  ['/map', 'Map', 'الخريطة', Map],
  ['/field', 'Meter log', 'سجل العدّاد', ClipboardList],
  ['/proof', 'Evidence', 'الأدلة', ShieldCheck],
] as const

export const PHASE_ICON: Record<Phase, typeof Sun> = {
  sunset: Sunset,
  night: MoonStar,
  sunrise: Sunrise,
  day: Sun,
}

function PhaseSwitch() {
  const { phase, override, setOverride, prepare } = useSky()
  const { t } = useI18n()
  const active = PHASES.indexOf(phase)
  return (
    <div className="phase-switch" dir="ltr" role="radiogroup" aria-label={t('sky.label')}>
      <span className="phase-slider" aria-hidden style={{ transform: 'translateX(' + active * 100 + '%)' }} />
      {PHASES.map((p, index) => {
        const Icon = PHASE_ICON[p]
        const label = t(`sky.${p}` as 'sky.day')
        return (
          <button
            key={p}
            role="radio"
            aria-checked={phase === p}
            tabIndex={phase === p ? 0 : -1}
            aria-label={label}
            title={override === p ? label + ' · ' + t('sky.auto') : label}
            data-testid={'button-sky-' + p}
            onPointerEnter={() => prepare(p)}
            onFocus={() => prepare(p)}
            onClick={() => setOverride(override === p ? null : p)}
            onKeyDown={(e) => {
              if (!['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(e.key)) return
              e.preventDefault()
              const step = ['ArrowLeft', 'ArrowUp'].includes(e.key) ? -1 : 1
              const next =
                e.key === 'Home'
                  ? 0
                  : e.key === 'End'
                    ? PHASES.length - 1
                    : (index + PHASES.length + step) % PHASES.length
              setOverride(PHASES[next])
              e.currentTarget.parentElement?.querySelectorAll('button')[next].focus({ preventScroll: true })
            }}
          >
            <Icon size={15} />
          </button>
        )
      })}
    </div>
  )
}

export function SitePicker() {
  const { site, setSiteId, locateDevice, locating, locateError } = useSite()
  const { t, lang } = useI18n()
  const currentLabel = site.id === 'device' ? t('site.device') : site.name[lang]
  return (
    <div className="picker flex items-center gap-1">
      <label className="sr-only" htmlFor="site">
        {t('site.label')}
      </label>
      <div className="veil-soft relative inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-medium ">
        <span className="max-w-[48vw] truncate">{currentLabel}</span>
        <ChevronDown className="h-3 w-3 shrink-0 opacity-65" />
        <select
          id="site"
          data-testid="select-site"
          value={site.id}
          onChange={(e) => setSiteId(e.target.value)}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
        >
          {site.id === 'device' && <option value="device">{t('site.device')}</option>}
          {SITES.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name[lang]}
            </option>
          ))}
        </select>
      </div>
      <button
        disabled={locating}
        aria-label={t('site.device')}
        onClick={() => void locateDevice()}
        data-testid="button-locate"
        title={locateError ? t('site.locateFailed') : locating ? t('site.locating') : t('site.device')}
        className={cn(
          'veil-soft rounded-full p-2',
          locating && 'animate-pulse',
          locateError && 'text-[hsl(6_72%_70%)]',
        )}
      >
        <LocateFixed className="h-3.5 w-3.5" />
      </button>
      {locateError && (
        <p role="alert" className="locate-error">
          {t('site.locateFailed')}
        </p>
      )}
    </div>
  )
}

export function Shell({ children }: { children: ReactNode }) {
  const [route] = useLocation()
  const loc = route.replace(/\/$/, '') || '/'
  const { t, lang, setLang } = useI18n()
  const { phase } = useSky()
  useEffect(() => {
    const page = NAV.find(([path]) => path === loc) ?? NAV[0]
    document.title = lang === 'ar' ? page[2] + ' · ثمد' : page[1] + ' · Thamad'
  }, [loc, lang])
  const [view, setView] = useState(false)
  const [play, setPlay] = useState(0)
  const shell = useRef<HTMLDivElement>(null)
  const previousSky = useRef(phase)
  useLayoutEffect(() => {
    if (phase === previousSky.current) return
    previousSky.current = phase
    const el = shell.current!
    el.setAttribute('data-shifting', '')
    const timeout = window.setTimeout(() => el.removeAttribute('data-shifting'), 500)
    return () => window.clearTimeout(timeout)
  }, [phase])
  const viewButton = useRef<HTMLButtonElement>(null)
  const viewLabel =
    lang === 'en' ? (view ? 'Close landscape' : 'View landscape') : view ? 'إغلاق المنظر' : 'عرض المنظر'
  useLayoutEffect(() => {
    window.scrollTo(0, 0)
    const sync = () => shell.current?.toggleAttribute('data-scrolled', window.scrollY > 6)
    sync()
    window.addEventListener('scroll', sync, { passive: true })
    return () => window.removeEventListener('scroll', sync)
  }, [loc])
  useEffect(() => {
    if (!view) return
    const el = shell.current!
    const overflow = document.documentElement.style.overflow
    document.documentElement.style.overflow = 'hidden'
    let timer = 0
    const wake = () => {
      el.removeAttribute('data-idle')
      clearTimeout(timer)
      timer = window.setTimeout(() => el.setAttribute('data-idle', ''), 3400)
    }
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setView(false)
        viewButton.current?.focus({ preventScroll: true })
      }
      wake()
    }
    wake()
    window.addEventListener('keydown', key)
    window.addEventListener('pointermove', wake)
    window.addEventListener('pointerdown', wake)
    return () => {
      document.documentElement.style.overflow = overflow
      window.removeEventListener('keydown', key)
      window.removeEventListener('pointermove', wake)
      window.removeEventListener('pointerdown', wake)
      clearTimeout(timer)
      el.removeAttribute('data-idle')
    }
  }, [view])
  return (
    <div ref={shell} data-view={view} className="farm relative min-h-[100dvh]" data-phase={phase}>
      <SkyBackdrop viewing={view} replay={play} />
      {view && (
        <button className="scene-play" data-testid="play-wildlife" onClick={() => setPlay((v) => v + 1)}>
          <span>
            {lang === 'en' ? 'Tap the landscape to animate the wildlife' : 'المس المنظر لتحريك الحيوانات'}
          </span>
        </button>
      )}
      <header className="mast">
        <div className="frame">
          <Link
            href="/"
            onClick={() => window.scrollTo(0, 0)}
            className="wordmark flex items-center gap-2"
            data-testid="link-home"
          >
            <ThamadLogo />
            <span className="font-display text-[27px] italic">Thamad</span>
            <span style={{ fontFamily: 'Amiri', color: LOGO_PALETTES[phase].wordmarkAr, fontSize: 22 }}>
              ثمد
            </span>
          </Link>
          <nav aria-label={t('nav.main')}>
            {NAV.map(([href, en, ar, Icon]) => (
              <Link
                key={href}
                href={href}
                onClick={() => {
                  if (loc === href) window.scrollTo(0, 0)
                }}
                data-testid={'nav-' + (href.slice(1) || 'plan')}
                aria-current={loc === href ? 'page' : undefined}
              >
                <Icon size={16} />
                {lang === 'en' ? en : ar}
              </Link>
            ))}
          </nav>
          <div className="utilities">
            <button
              className="view-toggle"
              data-testid="landscape"
              ref={viewButton}
              aria-label={viewLabel}
              title={viewLabel}
              aria-pressed={view}
              onClick={() => setView(!view)}
            >
              {view ? <X size={17} /> : <ScanEye size={17} />}
            </button>
            <PhaseSwitch />
            <button
              data-testid="button-lang"
              className="language"
              onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}
              aria-label={t('lang.switchLabel')}
            >
              <Languages size={16} />
              {t('lang.switch')}
            </button>
          </div>
        </div>
      </header>
      <main inert={view} className="frame relative z-10">
        {children}
      </main>
    </div>
  )
}
