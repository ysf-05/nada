import { useEffect, useState } from 'react'
import type { NightYield, Reading } from '../../model'

/** Base URL of the tray API (Cloudflare Worker). Unset means no hardware is connected yet. */
export const API_BASE: string | undefined = (import.meta.env.VITE_NADA_API as string | undefined)?.replace(/\/$/, '') || undefined

export interface Device { id: string; name: string; site_id: string | null; lat: number; lon: number; gel_g: number; area_m2: number }
export interface StoredForecast { night: string; grams_low: number; grams_mid: number; grams_high: number }
export interface TraySummary {
  device: Device
  nights: (Omit<NightYield, 'baselineAt' | 'peakAt'> & { baselineAt: string; peakAt: string; forecast: StoredForecast | null })[]
  forecasts: StoredForecast[]
  last: Reading | null
}

async function get<T>(path: string, signal?: AbortSignal): Promise<T> {
  if (!API_BASE) throw new Error('no api')
  const res = await fetch(API_BASE + path, { signal })
  if (!res.ok) throw new Error(`API ${res.status}`)
  return (await res.json()) as T
}

export const fetchSummary = (s?: AbortSignal) => get<TraySummary[]>('/api/summary', s)
export const fetchReadings = (id: string, fromIso: string, s?: AbortSignal) =>
  get<Reading[]>(`/api/readings?device_id=${encodeURIComponent(id)}&from=${encodeURIComponent(fromIso)}`, s)

export type Remote<T> = { status: 'off' } | { status: 'loading' } | { status: 'error' } | { status: 'ok'; data: T }

/** Poll an API call while mounted. */
export function usePolling<T>(fn: ((s: AbortSignal) => Promise<T>) | null, everyMs: number, deps: unknown[]): Remote<T> {
  const [state, setState] = useState<Remote<T>>(fn ? { status: 'loading' } : { status: 'off' })
  useEffect(() => {
    if (!fn) { setState({ status: 'off' }); return }
    let ctl = new AbortController()
    const run = () => {
      ctl.abort(); ctl = new AbortController()
      fn(ctl.signal).then((data) => setState({ status: 'ok', data })).catch(() => { if (!ctl.signal.aborted) setState((s) => (s.status === 'ok' ? s : { status: 'error' })) })
    }
    run()
    const id = setInterval(run, everyMs)
    return () => { clearInterval(id); ctl.abort() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
  return state
}
