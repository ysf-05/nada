import { useMemo } from 'react'
import { forecastNight, type NightForecast } from '../../model'
import { useSite } from './SiteContext'
import { loadCalibration, loadTray } from './trayConfig'
import { useForecast, type ForecastState } from './weather'

export type NightState = ForecastState | { status: 'nonight' } | { status: 'ready'; night: NightForecast }

/** Tonight's forecast for the selected site, run through the model. */
export function useNight(now: Date = new Date()): NightState {
  const { site } = useSite()
  const fc = useForecast(site.lat, site.lon)
  const hourKey = Math.floor(now.getTime() / 3600000)
  return useMemo<NightState>(() => {
    if (fc.status !== 'ok') return fc
    try {
      return { status: 'ready', night: forecastNight(fc.weather, site, new Date(hourKey * 3600000), loadTray(), loadCalibration('local')) }
    } catch {
      return { status: 'nonight' }
    }
  }, [fc, site, hourKey])
}
