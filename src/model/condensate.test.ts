import { describe, expect, it } from 'vitest'
import {
  AIR_DENSITY_KG_M3, COIL_OFF_C, COOLING_ON_C, condensateLitresPerHour, dailyCondensate, decodeClimate,
  humidityRatio, scorePlan, storageNeeded, waterBudget, type ClimateFile,
} from './index'

const flat = (days: number, temp: number, rh: number): ClimateFile => ({
  site: 't', lat: 23.1, lon: 53.8, start: '2025-01-01T00:00', hours: days * 24,
  temp10: Array(days * 24).fill(temp * 10), rh: Array(days * 24).fill(rh),
  wind10: Array(days * 24).fill(50), cloud: Array(days * 24).fill(0),
})

describe('AC condensate model', () => {
  it('is air density × flow × moisture removed', () => {
    const want = AIR_DENSITY_KG_M3 * 1000 * (humidityRatio(30, 60) - humidityRatio(11, 100))
    expect(condensateLitresPerHour(30, 60, 11, 1000)).toBeCloseTo(want, 9)
    expect(want).toBeGreaterThan(8)
    expect(want).toBeLessThan(11)
  })
  it('scales with the fresh-air flow', () => {
    expect(condensateLitresPerHour(32, 55, 11, 3000)).toBeCloseTo(3 * condensateLitresPerHour(32, 55, 11, 1000), 9)
  })
  it('makes nothing when the AC is off or the air is drier than the coil', () => {
    expect(condensateLitresPerHour(COOLING_ON_C - 0.1, 90, 11)).toBe(0)
    expect(condensateLitresPerHour(40, 10, 11)).toBe(0)
  })
  it('a colder coil removes more water (low ≤ mid ≤ high)', () => {
    const at = (c: number) => condensateLitresPerHour(30, 50, c)
    expect(at(COIL_OFF_C.low)).toBeLessThanOrEqual(at(COIL_OFF_C.mid))
    expect(at(COIL_OFF_C.mid)).toBeLessThanOrEqual(at(COIL_OFF_C.high))
  })
  it('daily totals follow the schedule', () => {
    const s = decodeClimate(flat(3, 30, 60))
    const all = dailyCondensate(s, 'allDay'), day = dailyCondensate(s, 'day')
    expect(all[0].v.mid).toBeCloseTo(24 * condensateLitresPerHour(30, 60, COIL_OFF_C.mid), 6)
    expect(day[0].v.mid).toBeCloseTo(11 * condensateLitresPerHour(30, 60, COIL_OFF_C.mid), 6)
  })
})

describe('plans with a second source', () => {
  it('counts extra water on the same days', () => {
    const machine = [10, 10, 10, 10], ac = [5, 5, 5, 5]
    expect(scorePlan(machine, 1, 15, 0, ac).shortDays).toBe(0)
    expect(scorePlan(machine, 1, 15, 0).shortDays).toBe(1)
    expect(storageNeeded(machine, 1, 15, ac)).toBe(0)
    expect(storageNeeded(machine, 1, 15)).toBe(20)
  })
})

describe('water budget', () => {
  it('uses the free source first and adds up to the need', () => {
    const b = waterBudget([10, 0, 10, 0], 1, 12, 0, [4, 4, 4, 4])
    expect(b.fromExtra).toBe(16)
    expect(b.fromMachines).toBe(16)
    expect(b.unmet).toBe(16)
    expect(b.fromExtra + b.fromMachines + b.unmet).toBe(4 * 12)
  })
  it('a tank carries surplus into dry days', () => {
    const b = waterBudget([20, 0], 1, 10, 10)
    expect(b.unmet).toBe(0)
    expect(b.fromMachines).toBe(20)
  })
})
