import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { ar, en, type StringKey } from './strings'

export type Lang = 'en' | 'ar'

interface I18nValue {
  lang: Lang
  dir: 'ltr' | 'rtl'
  setLang: (l: Lang) => void
  t: (key: StringKey, vars?: Record<string, string | number>) => string
  /** Locale for Intl formatting. Arabic keeps Western digits, as is common in the UAE. */
  locale: string
}

const I18nContext = createContext<I18nValue | null>(null)
const STORAGE_KEY = 'thamad.lang'

function initialLang(): Lang {
  try {
    const saved = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null
    return saved === 'ar' ? 'ar' : 'en'
  } catch {
    return 'en'
  }
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initialLang)
  const dir = lang === 'ar' ? 'rtl' : 'ltr'

  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = dir
    try {
      localStorage.setItem(STORAGE_KEY, lang)
    } catch {
      /*session only*/
    }
  }, [lang, dir])

  const t = useCallback(
    (key: StringKey, vars?: Record<string, string | number>) => {
      let s: string = (lang === 'ar' ? ar : en)[key] ?? en[key] ?? key
      if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v))
      return s
    },
    [lang],
  )

  const value = useMemo<I18nValue>(
    () => ({ lang, dir, setLang: setLangState, t, locale: lang === 'ar' ? 'ar-AE-u-nu-latn' : 'en-GB' }),
    [lang, dir, t],
  )
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useI18n() {
  const v = useContext(I18nContext)
  if (!v) throw new Error('useI18n must be used inside I18nProvider')
  return v
}
