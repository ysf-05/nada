import { describe, expect, it } from 'vitest'
import { observed, replay } from './reuse'
import { waterBudget } from './climate'

describe('well replacement', () => {
  const run = (v: (number | null)[], tank = 10, recovery = 100) =>
    replay(v, '2024-02-29', 1, { demand: 10, tank, recovery })
  it('credits no opening water and never counts a spill', () => {
    const r = run([0, 40, 0])
    expect(r.total).toMatchObject({ used: 20, well: 10, spill: 20, backupDays: 1 })
    expect(r.months[1].days).toBe(1)
    expect(r.months[2].used).toBe(20)
  })
  it('applies collection losses before demand and storage', () => {
    expect(run([40, 0], 0, 50).total).toMatchObject({ used: 10, captured: 20, spill: 10 })
    expect(run([40, 0], 10, 0).displaced).toBe(0)
  })
  it('does not carry water over gaps', () => {
    expect(run([20, null, 0])).toMatchObject({ gaps: 1, discarded: 10, total: { days: 2, used: 10 } })
  })
  it('conserves supply and demand', () => {
    const { total: t, stored } = run([12, 5, 7, 30, 48, 0, 24], 23, 80)
    expect(t.used + t.spill + stored).toBeCloseTo(t.captured)
    expect(t.used + t.well).toBeCloseTo(10 * t.days)
  })
  it('never attributes stored AC or opening inventory to a machine', () => {
    expect(waterBudget([0, 0, 0, 0], 0, 10, 10, [0, 20, 0, 0])).toMatchObject({
      openingUsed: 10,
      fromExtra: 20,
      fromMachines: 0,
      unmet: 10,
    })
  })
  it('limits field estimates by actual reuse and includes increases', () => {
    expect(
      observed([
        { date: '2025-03-02', before: 100, after: 50, reused: 12 },
        { date: '2025-03-03', before: 100, after: 105, reused: 8 },
      ]),
    ).toEqual({ net: 45, bounded: 7 })
  })
})
