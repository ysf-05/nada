import { useEffect, useState } from 'react'
import { TRAY_DEFAULTS, type Calibration, type Tray } from '@/model'

const KEY = 'thamad.tray'
const CAL_KEY = 'thamad.calibration'

export function loadTray(): Tray {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Tray | null
    if (v && v.dryGelGrams > 0 && v.areaM2 > 0) return v
  } catch { /* ignore */ }
  return { ...TRAY_DEFAULTS }
}

export function useTrayConfig(): [Tray, (t: Tray) => void] {
  const [tray, setTray] = useState<Tray>(loadTray)
  useEffect(() => localStorage.setItem(KEY, JSON.stringify(tray)), [tray])
  return [tray, setTray]
}

/** Per-tray calibration stored on this device. */
export function loadCalibration(deviceId: string): Calibration | undefined {
  try {
    const all = JSON.parse(localStorage.getItem(CAL_KEY) ?? '{}') as Record<string, Calibration>
    return all[deviceId]
  } catch { return undefined }
}
export function saveCalibration(deviceId: string, cal: Calibration) {
  const all = JSON.parse(localStorage.getItem(CAL_KEY) ?? '{}') as Record<string, Calibration>
  all[deviceId] = cal
  localStorage.setItem(CAL_KEY, JSON.stringify(all))
}
