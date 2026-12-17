import { describe, expect, it } from 'vitest'
import {
  calibrate, cleanSeries, fillGaps, forecastNight, integrateUptake, isExtrapolated,
  nightWindow, parseLocalTimes, uEq, localParts, ISOTHERM, sizeKit, forecastNights, nightlyYields, nightOf, type HourlyWeather,
} from './index'

describe('isotherm', () => {
  it('reproduces both fitted anchors', () => {
    expect(uEq(0.3)).toBeCloseTo(0.92, 2)
    expect(uEq(0.7)).toBeCloseTo(2.38, 2)
  })
  it('predicts about 3.2 g/g at 90% RH', () => {
    expect(uEq(0.9)).toBeCloseTo(3.24, 1)
  })
  it('is zero at RH 0 and finite at RH 1', () => {
    expect(uEq(0)).toBe(0)
    const top = uEq(1)
    expect(Number.isFinite(top)).toBe(true)
    expect(top).toBeCloseTo(ISOTHERM.a / (1 - ISOTHERM.b), 6)
  })
  it('clamps RH outside 0–1', () => {
    expect(uEq(-0.2)).toBe(0)
    expect(uEq(1.4)).toBe(uEq(1))
  })
  it('flags extrapolation outside 30–70% RH', () => {
    expect(isExtrapolated(0.2)).toBe(true)
    expect(isExtrapolated(0.5)).toBe(false)
    expect(isExtrapolated(0.85)).toBe(true)
  })
})

describe('kinetics', () => {
  it('approaches equilibrium and never overshoots', () => {
    const u = integrateUptake(Array(48).fill(0.7), 3)
    expect(u.at(-1)).toBeCloseTo(uEq(0.7), 4)
    for (let i = 1; i < u.length; i++) expect(u[i]).toBeGreaterThanOrEqual(u[i - 1])
  })
  it('stays at zero at RH 0', () => {
    expect(integrateUptake([0, 0, 0], 1).every((x) => x === 0)).toBe(true)
  })
  it('desorbs when RH falls', () => {
    const u = integrateUptake([0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.2, 0.2, 0.2], 2)
    expect(u[8]).toBeLessThan(u[5])
  })
  it('is stable for any positive tau and rejects tau <= 0', () => {
    expect(integrateUptake([0.5], 0.01)[0]).toBeCloseTo(uEq(0.5), 6)
    expect(() => integrateUptake([0.5], 0)).toThrow()
  })
})

describe('missing hours', () => {
  it('interpolates interior gaps and holds the ends', () => {
    const { values, filled } = fillGaps([null, 40, null, null, 70, undefined])
    expect(values).toEqual([40, 40, 50, 60, 70, 70])
    expect(filled).toEqual([true, false, true, true, false, true])
  })
  it('treats NaN as missing and throws when nothing is valid', () => {
    expect(fillGaps([10, NaN, 30]).values[1]).toBe(20)
    expect(() => fillGaps([null, null])).toThrow()
  })
})

describe('time zone (Asia/Dubai)', () => {
  it('parses Open-Meteo local times with the UTC offset', () => {
    const [d] = parseLocalTimes(['2026-12-17T00:00'], 14400)
    expect(d.toISOString()).toBe('2026-12-16T20:00:00.000Z')
  })
  it('reads local parts in Dubai regardless of the machine zone', () => {
    const p = localParts(new Date('2026-12-16T21:30:00Z'))
    expect([p.d, p.h, p.mi]).toEqual([17, 1, 30])
  })
  it('before 06:00 local, tonight is still last night', () => {
    const [s1] = nightWindow(new Date('2026-12-17T01:00:00Z')) // 05:00 Dubai, 17 Dec
    expect(s1.toISOString()).toBe('2026-12-16T11:00:00.000Z') // 15:00 Dubai, 16 Dec
    const [s2, e2] = nightWindow(new Date('2026-12-17T06:00:00Z')) // 10:00 Dubai
    expect(s2.toISOString()).toBe('2026-12-17T11:00:00.000Z')
    expect(e2.toISOString()).toBe('2026-12-18T14:00:00.000Z') // 18:00 Dubai next day
  })
})

/** Synthetic Liwa winter night: dry afternoon, humid night, drying morning. */
function syntheticWeather(rhAt: (localHour: number) => number | null): HourlyWeather {
  const times = Array.from({ length: 72 }, (_, i) => {
    const d = Math.floor(i / 24) + 16, h = i % 24
    return `2026-12-${String(d).padStart(2, '0')}T${String(h).padStart(2, '0')}:00`
  })
  const time = parseLocalTimes(times, 14400)
  const hours = time.map((_, i) => i % 24)
  return {
    time,
    rh: hours.map(rhAt),
    temp: hours.map((h) => 18 + 8 * Math.sin(((h - 9) / 24) * 2 * Math.PI)),
    dew: hours.map(() => 12),
    wind: hours.map(() => 8),
    cloud: hours.map(() => 5),
  }
}
const humidNight = (h: number) => (h >= 19 || h <= 6 ? 85 : h >= 11 && h <= 16 ? 30 : 55)
const LIWA = { lat: 23.12, lon: 53.77 }
const NOW = new Date('2026-12-17T08:00:00Z') // 12:00 Dubai

describe('forecastNight', () => {
  const f = forecastNight(syntheticWeather(humidNight), LIWA, NOW)
  it('orders the band low ≤ mid ≤ high at every hour', () => {
    for (const p of f.points) {
      expect(p.low).toBeLessThanOrEqual(p.mid + 1e-9)
      expect(p.mid).toBeLessThanOrEqual(p.high + 1e-9)
    }
  })
  it('uncovers after sunset and closes before the sun is high', () => {
    const uncover = localParts(f.uncover), close = localParts(f.close)
    expect(uncover.h).toBeGreaterThanOrEqual(17)
    expect(uncover.h).toBeLessThanOrEqual(18)
    expect(close.d).toBe(18)
    expect(close.h).toBeLessThanOrEqual(8)
    expect(f.collect && f.collect > f.close).toBe(true)
  })
  it('rates a humid calm clear night as good', () => {
    expect(f.verdict).toBe('good')
    expect(f.reasons).toEqual(['humid', 'calm', 'clear'])
    expect(f.extrapolated).toBe(true) // 85% RH is above the fitted span
  })
  it('computes litres as uptake × r × c', () => {
    expect(f.litres.mid).toBeCloseTo((f.grams.mid * 0.7 * 0.5) / 1000, 9)
  })
  it('flags but does not clip implausible uptake', () => {
    const tiny = forecastNight(syntheticWeather(humidNight), LIWA, NOW, { dryGelGrams: 100, areaM2: 0.005 })
    expect(tiny.implausible).toBe(true)
    expect(tiny.grams.mid).toBeCloseTo(f.grams.mid, 9)
  })
  it('survives missing hours and reports them', () => {
    const gappy = forecastNight(syntheticWeather((h) => (h === 22 || h === 23 ? null : humidNight(h))), LIWA, NOW)
    expect(gappy.filledHours).toBeGreaterThan(0)
    expect(Number.isFinite(gappy.grams.mid)).toBe(true)
  })
  it('rates a dry night as poor', () => {
    expect(forecastNight(syntheticWeather(() => 15), LIWA, NOW).verdict).toBe('poor')
  })
})

describe('calibrate', () => {
  const gel = 100
  const rh = Array.from({ length: 12 }, (_, i) => 60 + 2 * i)
  const make = (tau: number, k: number, drift = 0) => {
    const u = [0, ...integrateUptake(rh.slice(0, -1).map((v) => v / 100), tau, k)]
    return u.map((v, i) => ({ ts: new Date(Date.UTC(2026, 11, 17, 14 + i)), grams: 500 + v * gel + drift * i, rh: rh[i] }))
  }
  it('recovers tau and k from a clean curve', () => {
    const r = calibrate(cleanSeries(make(2, 0.8)), gel)
    expect(r.tauH).toBeGreaterThan(1.8)
    expect(r.tauH).toBeLessThan(2.2)
    expect(r.k).toBeCloseTo(0.8, 1)
    expect(r.warnings).toEqual([])
  })
  it('flags a negative load-cell drift and keeps the values', () => {
    const readings = make(2, 0.02, -3)
    const s = cleanSeries(readings)
    expect(s.negativeDrift).toBe(true)
    expect(s.minWater).toBeLessThan(-2)
    const r = calibrate(s, gel)
    expect(r.warnings).toContain('negative-drift')
    expect(Number.isFinite(r.k)).toBe(true)
  })
  it('refuses to fit too few points', () => {
    const r = calibrate(cleanSeries(make(2, 1).slice(0, 3)), gel)
    expect(r.warnings).toContain('too-few-points')
    expect(Number.isNaN(r.tauH)).toBe(true)
  })
})

describe('kit sizing', () => {
  it('rounds trays up and orders the range', () => {
    const r = sizeKit(14, 7, [{ low: 0.02, mid: 0.05, high: 0.1 }])!
    expect(r.trays).toEqual({ low: 20, mid: 40, high: 100 })
    expect(r.litres.mid).toBeCloseTo(40 * 0.05 * 7, 9)
  })
  it('averages several forecast nights', () => {
    const r = sizeKit(1, 1, [{ low: 0.1, mid: 0.2, high: 0.3 }, { low: 0.3, mid: 0.4, high: 0.5 }])!
    expect(r.perTrayNight.mid).toBeCloseTo(0.3, 9)
    expect(r.forecastNightsUsed).toBe(2)
  })
  it('returns null for an empty need and infinite trays for zero yield', () => {
    expect(sizeKit(0, 7, [{ low: 0.1, mid: 0.1, high: 0.1 }])).toBeNull()
    expect(sizeKit(1, 1, [{ low: 0, mid: 0.1, high: 0.2 }])!.trays.high).toBe(Infinity)
  })
  it('stops at the first night the forecast does not cover', () => {
    // synthetic data runs 16–18 Dec; the night of the 18th lacks its morning
    const nights = forecastNights(syntheticWeather(humidNight), LIWA, NOW, { dryGelGrams: 100, areaM2: 0.04 })
    expect(nights.length).toBe(1)
    expect(localParts(nights[0].uncover).d).toBe(17)
  })
})

describe('measured nightly yields', () => {
  const at = (iso: string) => new Date(iso + '+04:00').toISOString()
  const r = (iso: string, grams: number) => ({ device_id: 't1', ts: at(iso), grams, rh: 60, temp_c: 20 })
  it('groups by local night and measures peak minus evening baseline', () => {
    const ys = nightlyYields([
      r('2026-12-16T16:00', 512), r('2026-12-16T18:00', 500), r('2026-12-17T03:00', 640),
      r('2026-12-17T07:00', 690), r('2026-12-17T10:00', 610),
      r('2026-12-17T18:00', 505), r('2026-12-18T05:00', 560),
    ])
    expect(ys.map((y) => y.night)).toEqual(['2026-12-16', '2026-12-17'])
    expect(ys[0].captured).toBe(190)
    expect(ys[1].captured).toBe(55)
  })
  it('assigns early-morning readings to the previous night', () => {
    expect(nightOf(new Date(at('2026-12-17T02:00')))).toBe('2026-12-16')
    expect(nightOf(new Date(at('2026-12-17T13:00')))).toBeNull()
  })
  it('flags readings that fall below the baseline', () => {
    const ys = nightlyYields([r('2026-12-16T18:00', 500), r('2026-12-17T01:00', 495), r('2026-12-17T05:00', 520)])
    expect(ys[0].negativeDrift).toBe(true)
    expect(ys[0].captured).toBe(20)
  })
})
