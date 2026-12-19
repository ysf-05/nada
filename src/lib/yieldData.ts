import { useEffect, useState } from 'react'
import type { Range } from '@/model'

export interface MonthRow { month: number; days: number; p50: Range; p90: Range; mean: Range }

/** public/data/yield/<site>.json, written by scripts/build-yield.ts */
export interface SiteYield {
  site: string
  source: string
  grid: { lat: number; lon: number }
  from: string
  to: string
  awg: { unit: string; ratedLPerDay: number; months: MonthRow[]; dailyMid: (number | null)[]; energy: { runKw: number; kwhPerL: number | null; months: (number | null)[] } }
  tray: { dryGelGrams: number; areaM2: number; months: MonthRow[]; dailyMidMl: (number | null)[] }
  /** litres per day per `flowM3h` of fresh air through a building's AC coil */
  condensate: {
    flowM3h: number; coolingOnC: number; coilOffC: Range
    schedules: Record<'allDay' | 'day', { months: MonthRow[]; dailyMid: (number | null)[] }>
  }
}

export interface PlanRow { name: 'brochure' | 'average' | 'p90' | 'storage'; units: number | null; shortDays: number | null; tankEmptyDays: number | null }
export interface SiteProof {
  site: string
  grid: { lat: number; lon: number }
  testDays: number
  trainMeanLPerDay: number
  worstMonth: number
  worstMonthP90LPerDay: number
  testShareOfRated: number
  plans: PlanRow[]
  tray: { nights: number; perfectGainMedianPct: number; perfectGainMeanPct: number; totalGainPct: number; bestGainMedianPct: number; bestTotalGainPct: number }
}
export interface Proof { rules: string; needLPerDay: number; tankLitres: number; train: string; test: string; sites: SiteProof[] }

const cache = new Map<string, Promise<unknown>>()
function load<T>(path: string): Promise<T> {
  let p = cache.get(path)
  if (!p) {
    p = fetch(`${import.meta.env.BASE_URL}${path}`).then((r) => {
      if (!r.ok) throw new Error(`${path}: ${r.status}`)
      return r.json()
    })
    p.catch(() => cache.delete(path))
    cache.set(path, p)
  }
  return p as Promise<T>
}

export type Loaded<T> = { status: 'loading' } | { status: 'error' } | { status: 'ok'; data: T }

function useLoad<T>(path: string | null): Loaded<T> {
  const [state, setState] = useState<{path:string; result:Loaded<T>} | null>(null)
  useEffect(() => {
    if (!path) return
    let live = true
    const setS = (result:Loaded<T>) => setState({path,result})
    load<T>(path).then((data) => live && setS({ status: 'ok', data })).catch(() => live && setS({ status: 'error' }))
    return () => { live = false }
  }, [path])
  return state && state.path === path ? state.result : {status:'loading'}
}

export const useSiteYield = (climateId: string) => useLoad<SiteYield>(`data/yield/${climateId}.json`)
export const useProof = () => useLoad<Proof>('data/proof.json')

/** Mean of the monthly means: a whole-year average per day. */
export const yearMean = (months: MonthRow[], k: keyof Range = 'mid') =>
  months.reduce((a, m) => a + m.mean[k] * m.days, 0) / Math.max(1, months.reduce((a, m) => a + m.days, 0))

/** The month with the lowest P90 (mid). */
export const worstMonth = (months: MonthRow[]) => months.filter((m) => m.days > 0).reduce((a, m) => (m.p90.mid < a.p90.mid ? m : a))
export const bestMonth = (months: MonthRow[]) => months.filter((m) => m.days > 0).reduce((a, m) => (m.p50.mid > a.p50.mid ? m : a))

/** ASSUMPTION: verdict thresholds on the average share of rated output (a reading aid, not physics). */
export const VERDICT_SHARE = { works: 0.5, part: 0.25 }

export interface HiddenWater {
  flowM3h: number; coolingOnC: number; coilOffC: Range; from: string; to: string
  sites: { site: string; awgMonthsMean: number[]; kwhPerL: number | null
    schedules: Record<'allDay' | 'day', { month: number; mean: Range; p50: number; p90: number }[]> }[]
}
export function useHiddenWater() { return useLoad<HiddenWater>('data/hidden-water.json') }

/** Days in each calendar month, February averaged over leap years. */
export const MONTH_DAYS = [31, 28.25, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
