import { useEffect, useState, type ReactNode } from 'react'
import { Link, useLocation } from 'wouter'
import { motion } from 'framer-motion'
import { ChevronDown, Cloud, FlaskConical, Gauge, ShieldCheck, Languages, LocateFixed, Map, MoonStar, Package, Sun, Sunrise, Sunset, AirVent } from 'lucide-react'
import { useI18n } from '@/i18n/I18n'
import { useSite } from '@/lib/SiteContext'
import { SITES } from '@/lib/sites'
import { PHASES, SkyBackdrop, useSky, type Phase } from '@/components/sky/Sky'
import { LOGO_PALETTES, ThamadLogo } from '@/components/thamad/ThamadLogo'
import { cn } from '@/lib/utils'

const NAV = [
  { href: '/', key: 'nav.site', icon: Gauge },
  { href: '/hidden-water', key: 'nav.hidden', icon: AirVent },
  { href: '/plan', key: 'nav.plan', icon: Package },
  { href: '/proof', key: 'nav.proof', icon: ShieldCheck },
  { href: '/measure', key: 'nav.measure', icon: Cloud },
  { href: '/observatory', key: 'nav.observatory', icon: Map },
  { href: '/method', key: 'nav.method', icon: FlaskConical },
] as const

const ALIAS: Record<string, string> = { '/tray': '/measure', '/coach': '/measure', '/network': '/observatory', '/kit': '/plan', '/certificate': '/', '/tonight': '/' }

export const PHASE_ICON: Record<Phase, typeof Sun> = { sunset: Sunset, night: MoonStar, sunrise: Sunrise, day: Sun }

export function PhaseSwitch({ compact }: { compact?: boolean }) {
  const { phase, override, setOverride } = useSky()
  const { t } = useI18n()
  return (
    <div className="veil-soft flex items-center gap-0.5 rounded-full p-1" role="radiogroup" aria-label={t('sky.label')}>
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
            className={cn('relative flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs transition-colors', on ? 'text-[hsl(232_45%_10%)]' : 'text-[hsl(38_40%_90%/.75)] hover:text-[hsl(38_45%_96%)]')}
          >
            {on && <motion.span layoutId={compact ? 'skyPillC' : 'skyPill'} className="absolute inset-0 rounded-full bg-[hsl(38_50%_92%)]" transition={{ type: 'spring', stiffness: 380, damping: 32 }} />}
            <Icon className="relative h-3.5 w-3.5" />
            {!compact && <span className="relative hidden lg:inline">{t(`sky.${p}` as 'sky.day')}</span>}
          </button>
        )
      })}
    </div>
  )
}

function SitePicker() {
  const { site, setSiteId, locateDevice, locating, locateError } = useSite()
  const { t, lang } = useI18n()
  const currentLabel = site.id === 'device' ? t('site.device') : site.name[lang]
  return (
    <div className="flex items-center gap-1">
      <label className="sr-only" htmlFor="site">{t('site.label')}</label>
      <div className="veil-soft relative inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-medium text-[hsl(38_45%_93%)] transition-colors hover:bg-[hsl(232_40%_14%/.75)]">
        <span className="max-w-[140px] truncate">{currentLabel}</span>
        <ChevronDown className="h-3 w-3 shrink-0 opacity-65" />
        <select
          id="site"
          data-testid="select-site"
          value={site.id}
          onChange={(e) => setSiteId(e.target.value)}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
        >
          {site.id === 'device' && <option value="device" className="bg-[hsl(232_40%_12%)] text-[hsl(38_45%_93%)]">{t('site.device')}</option>}
          {SITES.map((s) => <option key={s.id} value={s.id} className="bg-[hsl(232_40%_12%)] text-[hsl(38_45%_93%)]">{s.name[lang]}</option>)}
        </select>
      </div>
      <button
        onClick={() => void locateDevice()}
        data-testid="button-locate"
        title={locateError ? t('site.locateFailed') : locating ? t('site.locating') : t('site.device')}
        className={cn('veil-soft rounded-full p-2', locating && 'animate-pulse', locateError && 'text-[hsl(6_72%_70%)]')}
      >
        <LocateFixed className="h-3.5 w-3.5" />
      </button>
    </div>
  )
}

export function Shell({ children }: { children: ReactNode }) {
  const [loc] = useLocation()
  const { t, lang, setLang } = useI18n()
  const { phase } = useSky()
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 14)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  return (
    <div className="grain relative min-h-[100dvh] text-[hsl(38_45%_93%)]">
      <SkyBackdrop />
      <header className={cn('sticky top-0 z-30 transition-all duration-300', scrolled ? 'bg-[hsl(232_44%_8%/.78)] backdrop-blur-xl border-b border-[hsl(38_40%_90%/.08)] shadow-[0_12px_32px_-16px_rgba(4,6,16,0.75)] py-3' : 'pt-4 pb-2')}>
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 md:px-8">
          <Link href="/" className="group flex items-center gap-2.5 shrink-0" data-testid="link-home">
            <ThamadLogo />
            <span className="flex items-baseline gap-2">
              <span className="font-display text-2xl italic leading-none">Thamad</span>
              <span
                className="font-['Amiri'] text-xl leading-none"
                style={{
                  color: LOGO_PALETTES[phase].wordmarkAr,
                  transition: 'color 1500ms cubic-bezier(0.4, 0, 0.2, 1)',
                }}
              >
                ثمد
              </span>
            </span>
          </Link>
          <nav aria-label={t('nav.main')} className="veil-soft mx-auto hidden md:flex items-center gap-0.5 rounded-full p-1">
            {NAV.map((n) => {
              const on = loc === n.href || ALIAS[loc] === n.href
              return (
                <Link key={n.href} href={n.href} data-testid={`link-nav-${n.key.split('.')[1]}`} className={cn('relative rounded-full px-3.5 py-1.5 text-[13px] transition-colors', on ? 'text-[hsl(232_45%_10%)]' : 'text-[hsl(38_40%_90%/.75)] hover:text-[hsl(38_45%_96%)]')}>
                  {on && <motion.span layoutId="navPill" className="absolute inset-0 rounded-full bg-[hsl(38_50%_92%)]" transition={{ type: 'spring', stiffness: 380, damping: 32 }} />}
                  <span className="relative">{t(n.key)}</span>
                </Link>
              )
            })}
          </nav>
          <div className="ms-auto md:ms-0 flex items-center gap-1.5">
            <div className="hidden sm:block"><PhaseSwitch compact /></div>
            <SitePicker />
            <button
              onClick={() => setLang(lang === 'en' ? 'ar' : 'en')}
              aria-label={t('lang.switchLabel')}
              data-testid="button-lang"
              className="veil-soft flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-medium"
            >
              <Languages className="h-3.5 w-3.5" />
              <span className={cn('hidden min-[400px]:inline', lang === 'en' && "font-['IBM_Plex_Sans_Arabic']")}>{t('lang.switch')}</span>
            </button>
          </div>
        </div>
      </header>
      <main className="relative z-10 mx-auto max-w-6xl px-4 pb-32 pt-8 md:px-8 md:pt-12 md:pb-24">{children}</main>
      {/* mobile tab bar */}
      <nav aria-label={t('nav.main')} className="veil fixed inset-x-3 bottom-3 z-40 grid grid-cols-7 rounded-2xl p-1 md:hidden">
        {NAV.map((n) => {
          const on = loc === n.href || ALIAS[loc] === n.href
          const Icon = n.icon
          return (
            <Link key={n.href} href={n.href} data-testid={`link-tab-${n.key.split('.')[1]}`} className={cn('flex min-w-0 flex-col items-center gap-0.5 rounded-xl px-0.5 py-2 text-[9px] leading-tight', on ? 'bg-[hsl(38_50%_92%)] text-[hsl(232_45%_10%)]' : 'text-[hsl(38_40%_90%/.7)]')}>
              <Icon className="h-4 w-4" />
              <span className="w-full truncate text-center">{t(n.key)}</span>
            </Link>
          )
        })}
      </nav>
    </div>
  )
}
