import defaults from '../src/model/default-map.json'
import { it, expect, describe } from 'vitest'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { SITES } from '../src/lib/sites'
import {
  baseline,
  balance,
  analyse,
  coilYield,
  directReuse,
  pressure,
  hours,
  pack,
  supply,
  weather,
  valid,
} from '../src/model/hourly'

describe('hourly reuse', () => {
  // kg dry air per 1000 m³ × humidity ratio change. Independent PsychroLib 2.5.0 SI:
  // (GetHumRatioFromRelHum - GetSatHumRatio(11,P))*1000/GetMoistAirVolume
  it.each([
    [30, 60, 0, 8.9420411],
    [32, 50, 179, 7.67452014],
    [46, 25, 125, 8.33567941],
    [24, 92, 50, 10.5913001],
  ])('matches PsychroLib at %i°C', (t, r, e, v) => {
    expect(coilYield(t, r, pressure(e))).toBeCloseTo(v, 6)
  })
  it('compares all 24 direct schedules with the hourly simulator, including midnight and clipping', () => {
    const input = Float64Array.from({ length: 24 * 31 }, (_, i) => (i * 47) % 61)
    for (const duration of [1, 2, 5, 24]) {
      const p = { ...baseline, duration, start: 23, tank: 0 }
      const direct = directReuse(input, p)
      direct.used.forEach((used, start) => expect(used).toBeCloseTo(balance(input, { ...p, start }).used, 6))
      expect(direct.used[direct.best]).toBeCloseTo(Math.max(...direct.used), 6)
      if (duration === 24) expect(direct.best).toBe(p.start)
    }
  })
  it('finds a no-storage match and keeps the current time when all hours tie', () => {
    const input = new Float64Array(48)
    input[23] = input[24] = 50
    const direct = directReuse(input, baseline)
    expect(direct.best).toBe(23)
    expect(direct.used[23]).toBe(18250)
    expect(directReuse(input.fill(0), baseline).best).toBe(baseline.start)
  })
  it('respects shutoff and dew point', () => {
    expect(coilYield(21, 100, 101325)).toBe(0)
    expect(coilYield(33, 10, 101325)).toBe(0)
  })
  it('does not irrigate at dawn from future production', () => {
    const input = new Float64Array(48)
    input[16] = 200
    expect(balance(input, { ...baseline, tank: 0 }).total).toMatchObject({ used: 0, well: 200, spill: 200 })
    expect(balance(input, { ...baseline, tank: 60 }).total).toMatchObject({ used: 60, well: 140, spill: 140 })
    expect(balance(input, { ...baseline, tank: 0, start: 16 }).total.used).toBe(50)
  })
  it('handles midnight and does not apply recovery twice to supplied litres', () => {
    const p = {
      ...baseline,
      measured: true,
      drain: 100,
      acHours: 2,
      acStart: 23,
      start: 23,
      tank: 0,
      recovery: 0,
    }
    const input = supply(null, p)
    expect(input[23]).toBe(50)
    expect(input[0]).toBe(50)
    expect(balance(input, p).coverage).toBe(1)
    expect(analyse(null, p).range).toBe(null)
  })
  it('reproduces the Liwa example and the independent later-year comparison', () => {
    const file = JSON.parse(gunzipSync(readFileSync('data/era5/liwa-village.json.gz')).toString())
    const raw = pack(file)
    const r = analyse(raw, baseline)
    expect(Math.round(r.used)).toBe(13155)
    expect(Math.round(r.tanks[0].used)).toBe(1701)
    const input = supply(weather(raw), baseline)
    const split = (Date.UTC(2022, 0) - Date.UTC(2010, 0)) / 3600000
    const train = input.slice(0, split)
    const test = input.slice(split)
    const run = (tank: number, samples: Float64Array) => balance(samples, { ...baseline, tank }).used
    const target = 0.95 * run(500, train)
    const choice = r.tanks.find((row) => run(row.tank, train) >= target)!.tank
    expect(choice).toBe(200)
    expect(r.check?.tank).toBe(choice)
    expect(r.check?.compared).toBe(choice)
    expect(r.check?.used).toBeCloseTo(run(choice, test), 6)
    expect(r.check?.maxUsed).toBeCloseTo(run(500, test), 6)
    expect(((100 * run(choice, test)) / run(500, test)).toFixed(1)).toBe('95.3')
  })
  it('uses no later-year weather for selection, even if the later years are humid', () => {
    const raw = pack(JSON.parse(gunzipSync(readFileSync('data/era5/liwa-village.json.gz')).toString()))
    const split = (Date.UTC(2022, 0) - Date.UTC(2010, 0)) / 3600000
    const p = { ...baseline, start: 19, tank: 75, demand: 80 }
    const first = analyse(raw, p).check!
    expect(first.tank).toBe(400)
    expect(first.compared).toBe(160)
    expect(first.ratio).toBeLessThan(1)
    const data = new DataView(raw)
    for (let i = split; i < hours; i++) data.setUint16(4 + 2 * i, 350 * 101 + 80, true)
    const wet = analyse(raw, p).check!
    expect(wet.tank).toBe(first.tank)
    expect(wet.compared).toBe(first.compared)
    expect(wet.reference).toBe(400)
    expect(wet.used).toBeGreaterThan(first.used)
    expect(analyse(raw, { ...p, flow: 0 }).check).toBeNull()
    expect(analyse(null, { ...p, measured: true }).check).toBeNull()
  })
  it('keeps comparison sizes valid for high demand and retains the custom tank', () => {
    const p = { ...baseline, measured: true, demand: 1000000, tank: 12345 }
    const result = analyse(null, p)
    expect(result.tanks.map((r) => r.tank)).toEqual([0, 12345, 250000, 500000, 1000000])
    expect(result.used).toBeGreaterThan(0)
  })
  it('retains a manually entered comparison after choosing an alternative', () => {
    const r = analyse(null, { ...baseline, measured: true, enteredTank: 75, enteredStart: 3 })
    expect(r.tanks.map((row) => row.tank)).toContain(75)
    expect(r.times.map((row) => row.start)).toContain(3)
  })
  it('rejects invalid plans and truncated records', () => {
    expect(valid({ ...baseline, acHours: 0 })).toBe(false)
    expect(valid({ ...baseline, start: 1.1 })).toBe(false)
    expect(() => weather(new ArrayBuffer(0))).toThrow()
    expect(() => balance(new Float64Array(23), baseline)).toThrow()
  })
  for (const site of SITES.filter((s) => s.id === s.climateId))
    it(site.id + ' conserves both sides and has full seasons', () => {
      const file = JSON.parse(gunzipSync(readFileSync('data/era5/' + site.id + '.json.gz')).toString())
      const raw = pack(file)
      const r = analyse(raw, baseline)
      expect(r.used).toBeCloseTo(defaults[site.id as keyof typeof defaults], 5)
      expect(r.total.days * 24).toBe(hours)
      expect(r.months[1].days).toBe(452)
      expect(r.total.used + r.total.spill + r.stock).toBeCloseTo(r.total.captured, 5)
      expect(r.total.used + r.total.well).toBeCloseTo(baseline.demand * r.total.days, 5)
      expect(r.range![0]).toBeLessThan(r.used)
      expect(r.range![1]).toBeGreaterThan(r.used)
      expect(r.tanks.every((t, i) => !i || t.used >= r.tanks[i - 1].used)).toBe(true)
      expect(r.smallest.used).toBeGreaterThanOrEqual(0.95 * r.tanks.at(-1)!.used)
      file.rh[200] = null
      expect(() => pack(file)).toThrow()
    })
})
