import { useEffect, type ReactNode } from 'react'
import { Link, useLocation } from 'wouter'
import { motion } from 'framer-motion'
import {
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
  ['/field', 'Meter log', 'العدّاد', ClipboardList],
  ['/proof', 'Evidence', 'الأدلة', ShieldCheck],
] as const

export const PHASE_ICON: Record<Phase, typeof Sun> = {
  sunset: Sunset,
  night: MoonStar,
  sunrise: Sunrise,
  day: Sun,
}

export function PhaseSwitch({ compact }: { compact?: boolean }) {
  const { phase, override, setOverride } = useSky()
  const { t } = useI18n()
  return (
    <div
      className="veil-soft flex items-center gap-0.5 rounded-full p-1"
      role="radiogroup"
      aria-label={t('sky.label')}
    >
      {PHASES.map((p) => {
        const Icon = PHASE_ICON[p]
        const on = phase === p
        return (
          <button
            key={p}
            role="radio"
            aria-checked={on}
            title={t(`sky.${p}` as 'sky.day')}
            onClick={() => setOverride(override === p ? null : p)}
            data-testid={`button-sky-${p}`}
            className={cn(
              'relative flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs transition-colors',
              on ? 'text-[hsl(232_45%_10%)]' : 'text-[hsl(38_40%_90%/.75)] hover:text-[hsl(38_45%_96%)]',
            )}
          >
            {on && (
              <motion.span
                layoutId={compact ? 'skyPillC' : 'skyPill'}
                className="absolute inset-0 rounded-full bg-[hsl(38_50%_92%)]"
                transition={{ type: 'spring', stiffness: 380, damping: 32 }}
              />
            )}
            <Icon className="relative h-3.5 w-3.5" />
            {!compact && <span className="relative hidden lg:inline">{t(`sky.${p}` as 'sky.day')}</span>}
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
      <div className="veil-soft relative inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-medium text-[hsl(38_45%_93%)] transition-colors hover:bg-[hsl(232_40%_14%/.75)]">
        <span className="max-w-[48vw] truncate">{currentLabel}</span>
        <ChevronDown className="h-3 w-3 shrink-0 opacity-65" />
        <select
          id="site"
          data-testid="select-site"
          value={site.id}
          onChange={(e) => setSiteId(e.target.value)}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
        >
          {site.id === 'device' && (
            <option value="device" className="bg-[hsl(232_40%_12%)] text-[hsl(38_45%_93%)]">
              {t('site.device')}
            </option>
          )}
          {SITES.map((s) => (
            <option key={s.id} value={s.id} className="bg-[hsl(232_40%_12%)] text-[hsl(38_45%_93%)]">
              {s.name[lang]}
            </option>
          ))}
        </select>
      </div>
      <button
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
    </div>
  )
}

export function Shell({ children }: { children: ReactNode }) {
  const [route] = useLocation()
  const loc = route.replace(/\/$/, '') || '/'
  const { t, lang, setLang } = useI18n()
  const { phase } = useSky()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [loc])
  return (
    <div className="farm relative min-h-[100dvh] text-[hsl(38_45%_93%)]" data-phase={phase}>
      <SkyBackdrop />
      <header className="mast">
        <div className="frame">
          <Link href="/" className="wordmark flex items-center gap-2" data-testid="link-home">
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
                data-testid={'nav-' + (href.slice(1) || 'plan')}
                aria-current={loc === href ? 'page' : undefined}
              >
                <Icon size={16} />
                {lang === 'en' ? en : ar}
              </Link>
            ))}
          </nav>
          <div className="utilities">
            <PhaseSwitch compact />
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
      <main className="frame relative z-10">{children}</main>
    </div>
  )
}
