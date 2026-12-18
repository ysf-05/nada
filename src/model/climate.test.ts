import { describe, expect, it } from 'vitest'
import {
  AWG_COIL_C, AWG_GEN_M1, awgLitresPerHour, correctionFactor, dailyAwg, decodeClimate, humidityRatio,
  monthlyStats, nightlyTray, quantile, scorePlan, uEq, unitsFor, type ClimateFile,
  bestWindow, integrateUptake, ISOTHERM, TAU_HOURS, AWG_RUN_KW, awgKwhPerHour, dailyAwgKwh,
} from './index'

const flat = (days: number, temp: number, rh: number): ClimateFile => ({
  site: 't', lat: 23.1, lon: 53.8, start: '2025-01-01T00:00', hours: days * 24,
  temp10: Array(days * 24).fill(temp * 10), rh: Array(days * 24).fill(rh),
  wind10: Array(days * 24).fill(50), cloud: Array(days * 24).fill(0),
})

describe('AWG model', () => {
  it('makes exactly the rated output at the rated point, for every coil case', () => {
    for (const c of [AWG_COIL_C.low, AWG_COIL_C.mid, AWG_COIL_C.high]) {
      expect(awgLitresPerHour(AWG_GEN_M1.ratedTempC, AWG_GEN_M1.ratedRh, c) * 24).toBeCloseTo(220, 6)
    }
  })
  it('makes nothing outside the operating range', () => {
    expect(awgLitresPerHour(14.9, 90, 7)).toBe(0)
    expect(awgLitresPerHour(41, 50, 7)).toBe(0)
    expect(awgLitresPerHour(30, 14, 7)).toBe(0)
  })
  it('makes nothing when the dew point is below the coil', () => {
    expect(awgLitresPerHour(35, 15, 7)).toBe(0)
  })
  it('rises with humidity and keeps low ≤ mid ≤ high below the rated point', () => {
    const at = (rh: number, c: number) => awgLitresPerHour(30, rh, c)
    expect(at(40, 7)).toBeLessThan(at(70, 7))
    expect(at(40, AWG_COIL_C.low)).toBeLessThanOrEqual(at(40, AWG_COIL_C.mid))
    expect(at(40, AWG_COIL_C.mid)).toBeLessThanOrEqual(at(40, AWG_COIL_C.high))
  })
  it('never makes more than the maker\'s stated maximum, even in very humid air', () => {
    expect(awgLitresPerHour(35, 90, AWG_COIL_C.high) * 24).toBeCloseTo(AWG_GEN_M1.maxLPerDay, 6)
    expect(awgLitresPerHour(30, 80, AWG_COIL_C.mid) * 24).toBeLessThanOrEqual(AWG_GEN_M1.maxLPerDay)
  })
  it('humidity ratio is about 20 g/kg for saturated air at 25 °C', () => {
    expect(humidityRatio(25, 100)).toBeCloseTo(0.0201, 3)
  })
})

describe('climate records', () => {
  it('decodes fixed-point files and keys days by local date', () => {
    const s = decodeClimate(flat(3, 20, 60))
    expect(s.temp[0]).toBe(20)
    expect(dailyAwg(s).map((d) => d.date)).toEqual(['2025-01-01', '2025-01-02', '2025-01-03'])
  })
  it('skips days with more than 3 missing hours', () => {
    const f = flat(2, 25, 60)
    for (let i = 0; i < 5; i++) f.rh[i] = null
    expect(dailyAwg(decodeClimate(f)).map((d) => d.date)).toEqual(['2025-01-02'])
  })
  it('tray nights: timer at steady 60% RH matches the closed-form uptake', () => {
    const nights = nightlyTray(decodeClimate(flat(4, 20, 60)))
    expect(nights.length).toBeGreaterThan(1)
    const expected = uEq(0.6) * (1 - Math.exp(-13 / 3)) * 100
    expect(nights[0].timer.mid).toBeCloseTo(expected, 3)
    expect(nights[0].timer.low).toBeLessThanOrEqual(nights[0].timer.mid)
    expect(nights[0].perfect.mid).toBeGreaterThan(0)
    for (const n of nights) expect(n.best).toBeGreaterThanOrEqual(n.timer.mid - 1e-9)
  })
})

describe('statistics and plans', () => {
  it('quantile interpolates', () => {
    expect(quantile([1, 2, 3, 4, 5], 0.5)).toBe(3)
    expect(quantile([0, 10], 0.1)).toBeCloseTo(1)
  })
  it('monthly P90 never exceeds P50', () => {
    const daily = Array.from({ length: 60 }, (_, i) => ({ date: `2025-0${i < 31 ? 1 : 2}-${String((i % 28) + 1).padStart(2, '0')}`, v: { low: i, mid: i * 2, high: i * 3 } }))
    const m = monthlyStats(daily)
    expect(m[0].p90.mid).toBeLessThanOrEqual(m[0].p50.mid)
    expect(m[2].days).toBe(0)
  })
  it('correction factor needs enough nights and is a ratio of sums', () => {
    expect(correctionFactor([{ measured: 1, modelled: 2 }])).toBeNull()
    expect(correctionFactor([{ measured: 1, modelled: 2 }, { measured: 2, modelled: 2 }, { measured: 3, modelled: 2 }])?.k).toBeCloseTo(1)
  })
  it('scores plans against a tank', () => {
    expect(unitsFor(100, 30)).toBe(4)
    const s = scorePlan([50, 50, 0, 0, 0], 1, 50, 100)
    expect(s.shortDays).toBeCloseTo(3 / 5)
    expect(s.tankEmptyDays).toBeCloseTo(1 / 5)
  })
})

describe('storage needed', () => {
  it('is the largest run of deficit (sequent peak)', async () => {
    const { storageNeeded } = await import('./index')
    expect(storageNeeded([100, 0, 0, 100, 0], 1, 50)).toBe(100)
    expect(storageNeeded([100, 100], 1, 50)).toBe(0)
    expect(storageNeeded([0, 0, 0], 5, 10)).toBe(30)
  })
})

describe('best window', () => {
  it('is at least the 18:00 to 07:00 timer and finds a humid spell anywhere in the night', () => {
    const rh = Array(28).fill(0.2)
    for (let i = 10; i < 14; i++) rh[i] = 0.9
    const timer = integrateUptake(rh.slice(3, 16), TAU_HOURS.mid, ISOTHERM.scale.mid).at(-1)!
    expect(bestWindow(rh)).toBeGreaterThanOrEqual(timer)
    expect(bestWindow(rh)).toBeGreaterThanOrEqual(Math.max(...integrateUptake(rh.slice(10, 18), TAU_HOURS.mid, ISOTHERM.scale.mid)))
  })
})

describe('machine energy', () => {
  it('uses 350 Wh per litre at the rated point', () => {
    const l = awgLitresPerHour(AWG_GEN_M1.ratedTempC, AWG_GEN_M1.ratedRh, 7)
    expect(awgKwhPerHour(AWG_GEN_M1.ratedTempC, AWG_GEN_M1.ratedRh, 7) / l).toBeCloseTo(0.35, 6)
    expect(AWG_RUN_KW).toBeCloseTo(3.208, 2)
  })
  it('uses nothing while idle, and more per litre in drier air', () => {
    expect(awgKwhPerHour(35, 15, 7)).toBe(0)
    const perL = (rh: number) => awgKwhPerHour(30, rh, 7) / awgLitresPerHour(30, rh, 7)
    expect(perL(35)).toBeGreaterThan(perL(70))
  })
  it('daily energy follows the running hours', () => {
    const s = decodeClimate(flat(2, AWG_GEN_M1.ratedTempC, AWG_GEN_M1.ratedRh))
    expect(dailyAwgKwh(s)[0].v.mid).toBeCloseTo(24 * AWG_RUN_KW, 6)
  })
})
