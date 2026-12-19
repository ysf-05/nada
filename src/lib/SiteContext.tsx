import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { DEFAULT_SITE_ID, SITES, type Site } from './sites'

interface SiteValue {
  site: Site
  setSiteId: (id: string) => void
  locateDevice: () => Promise<void>
  locating: boolean
  locateError: boolean
}

const SiteContext = createContext<SiteValue | null>(null)
const KEY = 'thamad.site'

export function SiteProvider({ children }: { children: ReactNode }) {
  const [site, setSite] = useState<Site>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Site | null
      const known = SITES.find((x) => x.id === saved?.id)
      if (known) return known
      if (saved?.id === 'device' && Number.isFinite(saved.lat) && Number.isFinite(saved.lon))
        return { ...saved, climateId: undefined, name: { en: 'My location', ar: 'موقعي' } }
    } catch {
      /* ignore */
    }
    return SITES.find((s) => s.id === DEFAULT_SITE_ID)!
  })
  const [locating, setLocating] = useState(false)
  const [locateError, setLocateError] = useState(false)

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(site))
    } catch {
      /*session only*/
    }
  }, [site])

  const value = useMemo<SiteValue>(
    () => ({
      site,
      locating,
      locateError,
      setSiteId: (id) => {
        const s = SITES.find((x) => x.id === id)
        if (s) {
          setSite(s)
          setLocateError(false)
        }
      },
      locateDevice: () =>
        new Promise<void>((resolve) => {
          if (!navigator.geolocation) {
            setLocateError(true)
            return resolve()
          }
          setLocating(true)
          navigator.geolocation.getCurrentPosition(
            (p) => {
              setSite({
                id: 'device',
                name: { en: 'My location', ar: 'موقعي' },
                lat: Math.round(p.coords.latitude * 100) / 100,
                lon: Math.round(p.coords.longitude * 100) / 100,
              })
              setLocating(false)
              setLocateError(false)
              resolve()
            },
            () => {
              setLocating(false)
              setLocateError(true)
              resolve()
            },
            { timeout: 10000, maximumAge: 600000 },
          )
        }),
    }),
    [site, locating, locateError],
  )
  return <SiteContext.Provider value={value}>{children}</SiteContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useSite() {
  const v = useContext(SiteContext)
  if (!v) throw new Error('useSite must be used inside SiteProvider')
  return v
}
