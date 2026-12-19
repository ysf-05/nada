/** Screening a dedicated non-potable load currently supplied entirely by a well.
 * Daily time step, use on the same day then store the surplus. Opening stock is
 * zero. A gap breaks carry-over. No machine production or external tank fill. */
export interface ReuseInputs {
  demand: number
  tank: number
  recovery: number
}
export const example: ReuseInputs = { demand: 100, tank: 200, recovery: 80 }

function period(month: number) {
  return { month, days: 0, generated: 0, captured: 0, used: 0, spill: 0, well: 0, backupDays: 0 }
}

export function replay(daily: (number | null)[], start: string, scale: number, inputs: ReuseInputs) {
  const { demand, tank, recovery } = inputs
  const day = new Date(start + 'T00:00:00Z')
  const months = Array.from({ length: 12 }, (_, i) => period(i + 1))
  const total = period(0)
  let stored = 0,
    gaps = 0,
    discarded = 0
  for (const v of daily) {
    const month = months[day.getUTCMonth()]
    day.setUTCDate(day.getUTCDate() + 1)
    if (v === null) {
      discarded += stored
      stored = 0
      gaps++
      continue
    }
    const generated = v * scale
    const captured = (generated * recovery) / 100
    const available = captured + stored
    const used = Math.min(available, demand)
    stored = Math.min(tank, available - used)
    const spill = Math.max(0, available - used - stored)
    for (const row of [month, total]) {
      row.days++
      row.generated += generated
      row.captured += captured
      row.used += used
      row.spill += spill
      row.well += demand - used
      if (demand - used > 1e-8) row.backupDays++
    }
  }
  const annual = 365 / Math.max(1, total.days)
  return {
    months,
    total,
    stored,
    discarded,
    gaps,
    annual,
    displaced: total.used * annual,
    coverage: total.used / Math.max(1, demand * total.days),
  }
}

export interface Reading {
  date: string
  before: number
  after: number
  reused: number
}
/** Paired equal-service days. A fall in well use cannot be credited beyond metered reuse.
 * Preserve increases so adverse days aren't silently excluded from the aggregate. */
export function observed(rows: Reading[]) {
  const net = rows.reduce((sum, r) => sum + r.before - r.after, 0)
  const bounded = rows.reduce((sum, r) => sum + Math.min(r.reused, r.before - r.after), 0)
  return { net, bounded }
}
