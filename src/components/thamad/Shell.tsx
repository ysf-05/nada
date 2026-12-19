import { useEffect, useState, type ReactNode } from 'react'
import { Link, useLocation } from 'wouter'
import { motion } from 'framer-motion'
import { ChevronDown, Gauge, ShieldCheck, Languages, LocateFixed, MoonStar, Package, Sun, Sunrise, Sunset, Droplets, ClipboardList, Menu, X } from 'lucide-react'
import { useI18n } from '@/i18n/I18n'
import { useSite } from '@/lib/SiteContext'
import { SITES } from '@/lib/sites'
import { PHASES, SkyBackdrop, useSky, type Phase } from '@/components/sky/Sky'
import { LOGO_PALETTES, ThamadLogo } from '@/components/thamad/ThamadLogo'
import { cn } from '@/lib/utils'

const NAV = [
  { href: '/', key: 'nav.reuse', icon: Droplets },
  { href: '/yield', key: 'nav.site', icon: Gauge },
  { href: '/plan', key: 'nav.plan', icon: Package },
  { href: '/field', key: 'nav.field', icon: ClipboardList },
  { href: '/proof', key: 'nav.proof', icon: ShieldCheck },
] as const
const MORE = [
  ['hidden-water', 'nav.hidden'], ['certificate', 'check.toCertificate'], ['method', 'nav.method'],
  ['measure', 'nav.measure'], ['observatory', 'nav.observatory'], ['tonight', 'nav.tonight'],
  ['coach', 'nav.coach'], ['kit', 'nav.kit'],
] as const
const ALIAS: Record<string, string> = { '/tray': '/measure', '/network': '/observatory' }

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
        <span className="max-w-[22vw] sm:max-w-[135px] truncate">{currentLabel}</span>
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
  const [route] = useLocation()
  const loc = route.replace(/\/$/, '') || '/'
  const { t, lang, setLang } = useI18n()
  const { phase } = useSky()
  const [more, setMore] = useState(false)
  const moreActive = !NAV.some(n => n.href === loc)
  useEffect(() => {
    setMore(false)
    window.scrollTo(0, 0)
  }, [loc])
  useEffect(() => {
    if (!more) return
    const close = (e: KeyboardEvent) => { if (e.key === 'Escape') setMore(false) }
    const outside = (e: Event) => { if (!(e.target as Element).closest('[data-menu]')) setMore(false) }
    window.addEventListener('keydown', close)
    window.addEventListener('pointerdown', outside)
    return () => { window.removeEventListener('keydown', close); window.removeEventListener('pointerdown', outside) }
  }, [more])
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
        <div className="mx-auto flex max-w-[1240px] items-center gap-2 px-4 md:px-8">
          <Link href="/" className="wordmark group flex items-center gap-2.5 shrink-0" data-testid="link-home">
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
          <nav aria-label={t('nav.main')} className="veil-soft mx-auto hidden lg:flex items-center gap-0.5 rounded-full p-1">
            {NAV.map((n) => {
              const on = loc === n.href || ALIAS[loc] === n.href
              return (
                <Link key={n.href} href={n.href} aria-current={on?"page":undefined} data-testid={`link-nav-${n.key.split('.')[1]}`} className={cn('relative rounded-full px-3 py-2 text-[13px] whitespace-nowrap transition-colors', on ? 'text-[hsl(232_45%_10%)]' : 'text-[hsl(38_40%_90%/.75)] hover:text-[hsl(38_45%_96%)]')}>
                  {on && <motion.span layoutId="navPill" className="absolute inset-0 rounded-full bg-[hsl(38_50%_92%)]" transition={{ type: 'spring', stiffness: 380, damping: 32 }} />}
                  <span className="relative">{t(n.key)}</span>
                </Link>
              )
            })}
            <button type="button" data-menu aria-expanded={more} aria-controls="more-links" onClick={() => setMore(!more)}
              className={'flex items-center gap-1 rounded-full px-3 py-2 text-[13px] ' + (moreActive || more ? 'bg-orange-50 text-slate-950' : '')}>{t('nav.more')}<ChevronDown size={14} /></button>
          </nav>
          <div className="ms-auto lg:ms-0 flex items-center gap-1.5">
            <div className="hidden sm:block lg:hidden xl:block"><PhaseSwitch compact /></div>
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
        <div id="more-links" data-menu hidden={!more} className="more-links veil">
          <div className="mb-3 flex items-center justify-between gap-3"><PhaseSwitch compact={false} /><button className="p-2" onClick={() => setMore(false)} aria-label={lang === 'ar' ? 'إغلاق' : 'Close'}><X size={18}/></button></div>
          <Link href="/yield" className="block rounded-xl px-3 py-2.5 text-sm min-[480px]:hidden" onClick={() => setMore(false)}>{t('nav.site')}</Link>
          <a className="block rounded-xl px-3 py-2.5 text-sm text-teal-100 hover:bg-white/10" href={import.meta.env.BASE_URL+'walkthrough.mp4'} target="_blank" rel="noreferrer">{lang==='ar'?'شاهد العرض بالإنجليزية · 57 ثانية':'Watch the demo · 57 seconds'}</a>
          {MORE.map(([path,key]) => <Link key={path} href={'/'+path} onClick={() => setMore(false)}
            className={'block rounded-xl px-3 py-2.5 text-sm hover:bg-white/10 ' + ((ALIAS[loc] ?? loc) === '/'+path ? 'bg-white/15' : '')}>{t(key)}</Link>)}
        </div>
      </header>
      <main className="relative z-10 mx-auto max-w-[1240px] px-4 pb-28 pt-5 md:px-8 md:pt-8 lg:pb-20">{children}</main>
      {/* mobile tab bar */}
      <nav aria-label={t('nav.main')} className="veil fixed mobile-nav inset-x-2 bottom-2 z-40 grid grid-cols-5 min-[480px]:grid-cols-6 rounded-2xl p-1 lg:hidden">
        {NAV.map((n) => {
          const on = loc === n.href || ALIAS[loc] === n.href
          const Icon = n.icon
          return (
            <Link key={n.href} href={n.href} aria-current={on?"page":undefined} data-testid={`link-tab-${n.key.split('.')[1]}`} className={cn(n.href === '/yield' && 'max-[479px]:hidden', 'flex min-w-0 flex-col items-center gap-0.5 rounded-xl px-0.5 py-2 text-[11px] leading-tight', on ? 'bg-[hsl(38_50%_92%)] text-[hsl(232_45%_10%)]' : 'text-[hsl(38_40%_90%/.7)]')}>
              <Icon className="h-4 w-4" />
              <span className="text-center">{t(n.key)}</span>
            </Link>
          )
        })}
        <button data-menu aria-expanded={more} aria-controls="more-links" onClick={() => setMore(!more)} className={'flex flex-col items-center justify-center gap-1 rounded-xl text-[11px] ' + (moreActive || more ? 'bg-white/15' : '')}><Menu size={16}/>{t('nav.more')}</button>
      </nav>
    </div>
  )
}
