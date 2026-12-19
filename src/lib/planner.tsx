import { createContext, useState, useEffect, useContext, type ReactNode } from 'react'
import { valid, baseline, budgetDefaults, type Plan, type Analysis } from '@/model/hourly'
import { useI18n } from '@/i18n/I18n'
import { useSite } from './SiteContext'
import { climateFor, SITES } from './sites'

import defaults from '../model/default-map.json'
const store = 'thamad.plan.hourly'
function loadPlan(): Plan {
  try {
    const saved = JSON.parse(localStorage.getItem(store) ?? 'null')
    const plan = { ...budgetDefaults, ...saved }
    if (valid(plan)) return plan
  } catch {
    /* session only */
  }
  return baseline
}
const Context = createContext<{ p: Plan; change: (next: Partial<Plan>) => void } | null>(null)
export function PlanProvider({ children }: { children: ReactNode }) {
  const [p, set] = useState(loadPlan)
  const change = (next: Partial<Plan>) => {
    const updated = next === baseline ? baseline : { ...p, ...next }
    if (!updated.tank && updated.tankOnly) updated.tankOnly = false
    if (!valid(updated)) return
    set(updated)
    try {
      localStorage.setItem(store, JSON.stringify(updated))
    } catch {
      /* session only */
    }
  }
  return <Context.Provider value={{ p, change }}>{children}</Context.Provider>
}
export function usePlan() {
  const { lang, locale } = useI18n()
  const { site, setSiteId } = useSite()
  const record = climateFor(site)
  const climate = SITES.find((s) => s.id === record.id)!
  const tr = (en: string, ar: string) => (lang === 'en' ? en : ar)
  const n = (v: number, digits = 0) =>
    v.toLocaleString(locale, { maximumFractionDigits: digits, minimumFractionDigits: digits })
  const percent = (ratio: number) =>
    ratio > 0 && ratio < 0.05 ? '<0.1%' : ratio > 99.95 && ratio < 99.999999 ? '>99.9%' : n(ratio, 1) + '%'
  return {
    percent,
    ...useContext(Context)!,
    lang,
    site,
    setSiteId,
    record,
    climate,
    tr,
    n,
    L: tr('L', 'لتر'),
    yr: tr('L/year', 'لتر/سنة'),
  }
}

let worker: Worker | undefined
const results = new Map<string, Analysis | number | null>()
const subscribers = new Map<string, Set<() => void>>()
function finish(key: string, value: Analysis | number | null) {
  if (value !== null) {
    results.set(key, value)
    if (results.size > 64) results.delete(results.keys().next().value!)
  }
  subscribers.get(key)?.forEach((fn) => fn())
  subscribers.delete(key)
}
export function useModel<M extends boolean>(id: string, p: Plan, map: M) {
  type Result = M extends true ? number : Analysis
  const key = JSON.stringify({
    id: !map && p.measured ? 'drain' : id,
    p: { ...p, ...budgetDefaults },
    map,
  })
  const preset =
    map &&
    (Object.keys(baseline) as (keyof Plan)[]).every(
      (k) => k in budgetDefaults || k === 'drain' || p[k] === baseline[k],
    )
      ? defaults[id as keyof typeof defaults]
      : undefined
  const [state, set] = useState<{ key: string; value: Result | null }>()
  useEffect(() => {
    if (preset !== undefined || results.has(key)) return
    const done = () => set({ key, value: (results.get(key) ?? null) as Result | null })
    if (!subscribers.has(key)) {
      subscribers.set(key, new Set([done]))
      try {
        if (!worker) {
          worker = new Worker(new URL('./plan.worker.ts', import.meta.url), { type: 'module' })
          worker.onmessage = ({ data }) => finish(data.key, data.value)
          worker.onerror = () => {
            worker?.terminate()
            worker = undefined
            for (const k of subscribers.keys()) finish(k, null)
          }
        }
        worker.postMessage({
          ...JSON.parse(key),
          key,
          base: new URL(import.meta.env.BASE_URL, location.href).href,
        })
      } catch {
        finish(key, null)
      }
    } else subscribers.get(key)!.add(done)
    return () => {
      subscribers.get(key)?.delete(done)
    }
  }, [key, preset])
  if (preset !== undefined) return preset as Result
  return results.has(key) ? (results.get(key) as Result) : state?.key === key ? state.value : undefined
}
export const clock = (h: number) => String(h % 24).padStart(2, '0') + ':00'
