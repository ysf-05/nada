import { useCallback, useEffect, useState } from 'react'
import { parseLocalTimes, type HourlyWeather } from '../../model'

export const OPEN_METEO_URL = 'https://open-meteo.com/'
const VARS = 'temperature_2m,relative_humidity_2m,dew_point_2m,wind_speed_10m,cloud_cover'

interface OMResponse {
  utc_offset_seconds: number
  hourly: {
    time: string[]
    temperature_2m: (number | null)[]
    relative_humidity_2m: (number | null)[]
    dew_point_2m: (number | null)[]
    wind_speed_10m: (number | null)[]
    cloud_cover: (number | null)[]
  }
}

export function toHourly(r: OMResponse): HourlyWeather {
  const h = r.hourly
  return {
    time: parseLocalTimes(h.time, r.utc_offset_seconds),
    temp: h.temperature_2m,
    rh: h.relative_humidity_2m,
    dew: h.dew_point_2m,
    wind: h.wind_speed_10m,
    cloud: h.cloud_cover,
  }
}

export async function fetchForecast(lat: number, lon: number, days = 16, signal?: AbortSignal, pastDays = 1): Promise<HourlyWeather> {
  const key = `nada.om.${lat.toFixed(2)},${lon.toFixed(2)},${days},${pastDays}`
  try {
    const cached = JSON.parse(sessionStorage.getItem(key) ?? 'null') as { at: number; body: OMResponse } | null
    if (cached && Date.now() - cached.at < 30 * 60_000) return toHourly(cached.body)
  } catch { /* ignore */ }
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    `&hourly=${VARS}&timezone=Asia%2FDubai&past_days=${pastDays}&forecast_days=${days}&wind_speed_unit=kmh`
  const res = await fetch(url, { signal })
  if (!res.ok) throw new Error(`Open-Meteo ${res.status}`)
  const body = (await res.json()) as OMResponse
  try { sessionStorage.setItem(key, JSON.stringify({ at: Date.now(), body })) } catch { /* ignore */ }
  return toHourly(body)
}

export type ForecastState =
  | { status: 'loading' }
  | { status: 'error'; retry: () => void }
  | { status: 'ok'; weather: HourlyWeather }

export function useForecast(lat: number, lon: number, days = 16): ForecastState {
  const [state, setState] = useState<ForecastState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const retry = useCallback(() => setAttempt((a) => a + 1), [])
  useEffect(() => {
    const ctl = new AbortController()
    setState({ status: 'loading' })
    fetchForecast(lat, lon, days, ctl.signal)
      .then((weather) => setState({ status: 'ok', weather }))
      .catch((e) => { if (!ctl.signal.aborted) { console.warn(e); setState({ status: 'error', retry }) } })
    return () => ctl.abort()
  }, [lat, lon, days, attempt, retry])
  return state
}
