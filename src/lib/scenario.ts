import { useState } from 'react'
import { example, type ReuseInputs } from '@/model/reuse'

const key = 'thamad.reuse'
export function useScenario() {
  const [state, setState] = useState<ReuseInputs>(() => {
    try {
      const s = JSON.parse(localStorage.getItem(key) || 'null')
      if (
        s &&
        [s.tank, s.recovery, s.demand].every(Number.isFinite) &&
        s.demand >= 1 &&
        s.tank >= 0 &&
        s.recovery >= 0 &&
        s.recovery <= 100
      )
        return s
    } catch {
      /* Private mode */
    }
    return example
  })
  const save = (next: ReuseInputs) => {
    setState(next)
    try {
      localStorage.setItem(key, JSON.stringify(next))
    } catch {
      /* Session only */
    }
  }
  return [state, save] as const
}

export function download(name: string, rows: (string | number)[][]) {
  const csv = rows.map((row) => row.join(',')).join('\r\n') + '\r\n'
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  link.download = 'thamad-' + name + '.csv'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}
