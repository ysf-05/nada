import { NavLink, Outlet } from 'react-router-dom'
import { useI18n } from '../i18n/I18n'
import type { StringKey } from '../i18n/strings'
import { useSite } from '../lib/SiteContext'
import { SITES } from '../lib/sites'
import { Sky } from '../design/Sky'
import { IconCoach, IconKit, IconNetwork, IconTonight, IconTray } from '../design/Icons'

const NAV: { to: string; key: StringKey; Icon: () => React.JSX.Element }[] = [
  { to: '/', key: 'nav.tonight', Icon: IconTonight },
  { to: '/coach', key: 'nav.coach', Icon: IconCoach },
  { to: '/tray', key: 'nav.tray', Icon: IconTray },
  { to: '/network', key: 'nav.network', Icon: IconNetwork },
  { to: '/kit', key: 'nav.kit', Icon: IconKit },
]

function SitePicker() {
  const { t, lang } = useI18n()
  const { site, setSiteId, locateDevice, locating } = useSite()
  return (
    <label className="relative flex items-center gap-2 text-sm">
      <span className="sr-only">{t('site.label')}</span>
      <select
        value={site.id}
        onChange={(e) => (e.target.value === 'device' ? locateDevice() : setSiteId(e.target.value))}
        className="max-w-[11rem] appearance-none truncate rounded-full border border-ivory/25 bg-navy/40 py-1.5 ps-3 pe-8 text-ivory backdrop-blur-sm hover:border-ivory/50"
      >
        {SITES.map((s) => (
          <option key={s.id} value={s.id} className="bg-night">{s.name[lang]}</option>
        ))}
        <option value="device" className="bg-night">{locating ? t('site.locating') : t('site.device')}</option>
      </select>
      <svg className="pointer-events-none absolute end-3 text-ivory-dim" width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
        <path d="M1 3l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.4" />
      </svg>
    </label>
  )
}

export function Shell() {
  const { t, lang, setLang } = useI18n()
  const { locateError } = useSite()
  const linkCls = ({ isActive }: { isActive: boolean }) =>
    `transition-colors ${isActive ? 'text-ivory' : 'text-ivory-dim hover:text-ivory'}`

  return (
    <div className="relative min-h-dvh">
      <Sky />
      <header className="mx-auto flex max-w-6xl items-center gap-4 px-5 pt-5 md:px-10 md:pt-8">
        <NavLink to="/" className="flex items-baseline gap-2 me-auto" aria-label={t('appName')}>
          <span className="display text-3xl">{lang === 'ar' ? 'ندى' : <em>Nada</em>}</span>
          <span className="hidden font-display text-lg text-ivory-dim sm:inline" lang={lang === 'ar' ? 'en' : 'ar'}>
            {lang === 'ar' ? 'Nada' : 'ندى'}
          </span>
        </NavLink>

        <nav aria-label={t('nav.main')} className="hidden items-center gap-6 text-sm md:flex">
          {NAV.map(({ to, key }) => (
            <NavLink key={to} to={to} end={to === '/'} className={linkCls}>{t(key)}</NavLink>
          ))}
          <NavLink to="/method" className={linkCls}>{t('nav.method')}</NavLink>
        </nav>

        <SitePicker />
        <button
          type="button"
          onClick={() => setLang(lang === 'en' ? 'ar' : 'en')}
          aria-label={t('lang.switchLabel')}
          className="rounded-full px-2 py-1 text-sm text-ivory-dim hover:text-ivory"
          lang={lang === 'en' ? 'ar' : 'en'}
        >
          {t('lang.switch')}
        </button>
      </header>
      {locateError && (
        <p role="status" className="mx-auto max-w-6xl px-5 pt-3 text-sm text-horizon md:px-10">{t('site.locateFailed')}</p>
      )}

      <main className="mx-auto max-w-6xl px-5 pt-10 pb-40 md:px-10 md:pt-16">
        <Outlet />
        <footer className="mt-24 border-t border-ivory/10 pt-6 text-sm md:hidden">
          <NavLink to="/method" className="text-ivory-dim underline underline-offset-4 hover:text-ivory">{t('nav.method')}</NavLink>
        </footer>
      </main>

      {/* Mobile tab bar */}
      <nav
        aria-label={t('nav.main')}
        className="fixed inset-x-0 bottom-0 z-10 border-t border-ivory/10 bg-navy/70 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
      >
        <ul className="mx-auto grid max-w-md grid-cols-5">
          {NAV.map(({ to, key, Icon }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  `flex flex-col items-center gap-1 py-2.5 text-[0.6875rem] ${isActive ? 'text-ivory' : 'text-ivory-dim'}`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon />
                    <span>{t(key)}</span>
                    <span className={`h-0.5 w-4 rounded-full ${isActive ? 'bg-horizon' : 'bg-transparent'}`} />
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}
