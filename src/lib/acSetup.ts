import { useEffect, useState } from 'react'
import type { Schedule } from '@/model'

/** A building's fresh-air flow through its AC, shared by Site check and Plan, kept on this device. */
export interface AcSetup { flowM3h: number; schedule: Schedule }

const KEY = 'thamad.ac'
export const AC_DEFAULT: AcSetup = { flowM3h: 1000, schedule: 'allDay' }
/** 1 cubic foot per minute in m³/h (exact conversion: 0.3048³ × 60). */
export const M3H_PER_CFM = 1.699

function load(): AcSetup {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null') as AcSetup | null
    if (v && Number.isFinite(v.flowM3h) && v.flowM3h >= 0 && (v.schedule === 'allDay' || v.schedule === 'day')) return v
  } catch { /* ignore */ }
  return { ...AC_DEFAULT }
}

export function useAcSetup(): [AcSetup, (a: AcSetup) => void] {
  const [ac, setAc] = useState<AcSetup>(load)
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(ac)) } catch { /* Session only */ } }, [ac])
  return [ac, setAc]
}
