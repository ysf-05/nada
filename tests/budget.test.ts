import { expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { analyse, baseline, valid, pack, balance, weather, supply } from '../src/model/hourly'
import { budget } from '../src/model/budget'

const profiles = {
  used: 11000,
  lower: 9000,
  direct: { best: 2, used: [0, 800, 1000] },
  lowerDirect: [0, 790, 750],
}
const plan = { ...baseline, tankOnly: true, price: 10, tankUpkeep: 20, tankCost: 400 }

it('checks the extra tank quote against direct reuse and the same schedule under lower collection', () => {
  const v = budget(profiles, plan)
  expect(v.normal).toMatchObject({ volume: 10, net: 80, limit: 400, breakEven: 10, payback: 5, fits: true })
  expect(v.lower).toMatchObject({ volume: 8.25, net: 62.5, limit: 312.5, fits: false })
  expect(budget(profiles, { ...plan, directHour: 1 }).lower.volume).toBe(8.21)
  expect(budget(profiles, { ...plan, directHour: 0 }).normal.volume).toBe(11)
})
it('keeps full retrofit costs distinct and suppresses tank comparisons at zero capacity', () => {
  for (const p of [
    { ...plan, tank: 0 },
    { ...plan, tankOnly: false },
  ]) {
    const result = budget(profiles, { ...p, cost: 800, upkeep: 30, horizon: 10 })
    expect(result.normal).toMatchObject({ volume: 11, net: 80, payback: 10, limit: 800, fits: true })
    expect(result.upgrade).toBe(false)
  }
})
it('does not promise payback with no quote, no advantage or a net loss', () => {
  expect(budget(profiles, { ...plan, tankCost: 0 }).normal).toMatchObject({
    fits: false,
    payback: null,
    breakEven: null,
  })
  expect(budget(profiles, { ...plan, price: 0 }).normal).toMatchObject({
    fits: false,
    payback: null,
    breakEven: 10,
  })
  expect(budget({ ...profiles, used: 900 }, plan).normal).toMatchObject({
    fits: false,
    payback: null,
    breakEven: null,
    limit: 0,
  })
  expect(budget(profiles, { ...plan, tankUpkeep: 100 }).normal.payback).toBeNull()
  expect(valid({ ...plan, horizon: 0 })).toBe(false)
  expect(valid({ ...plan, directHour: 24 })).toBe(false)
  expect(valid({ ...plan, tankCost: NaN })).toBe(false)
})
it('matches a new simulation for both sides of the Liwa stress comparison', () => {
  const raw = pack(JSON.parse(gunzipSync(readFileSync('data/era5/liwa-village.json.gz')).toString()))
  const r = analyse(raw, plan)
  const result = budget(r, plan)
  const reduced = supply(weather(raw), { ...plan, recovery: 60 })
  const direct = balance(reduced, { ...plan, tank: 0, start: 8 })
  expect(result.hour).toBe(8)
  expect(result.normal.volume).toBeCloseTo(11.403, 3)
  expect(result.lower.volume).toBeCloseTo((balance(reduced, plan).used - direct.used) / 1000, 7)
})

it('keeps retail tariffs separate from pump cost and excludes surplus revenue', () => {
  const p = { ...baseline, price: 8 }
  for (const [costSource, rate] of [
    ['farm', 3.13],
    ['commercial', 7.84],
    ['recycled', 1.7],
    ['bill', 3.51],
  ] as const) {
    const input = { ...p, costSource, billRate: 3.51 }
    const whole = budget(profiles, input)
    expect(whole.purchased).toBe(true)
    expect(whole.normal.gross).toBeCloseTo(11 * rate, 8)
    expect(whole.normal.net).toBeCloseTo(11 * rate, 8)
    expect(budget(profiles, { ...input, tankOnly: true }).normal.net).toBeCloseTo(10 * rate, 8)
    expect(budget(profiles, { ...input, tankOnly: true }).lower.net).toBeCloseTo(8.25 * rate, 8)
  }
  expect(budget(profiles, p).normal.net).toBe(88)
  expect(budget(profiles, { ...p, costSource: 'pump', pumpKwh: 2 }).price).toBeCloseTo(0.09, 9)
  expect(budget(profiles, { ...p, costSource: 'pump', pumpKwh: 2, powerFils: 20 }).price).toBeCloseTo(0.4, 9)
  expect(valid({ ...p, costSource: 'unsupported' } as unknown as typeof p)).toBe(false)
})
it('a full tank and unused condensate cannot generate cash beyond avoided purchases', () => {
  const p = { ...baseline, costSource: 'farm' as const, measured: true, drain: 1000 }
  const r = analyse(null, p)
  expect(r.total.spill).toBeGreaterThan(0)
  expect(budget(r, p).normal.gross).toBeCloseTo(36.5 * 3.13, 7)
  // Direct reuse is capped at the 2 watering hours. At 1,000 L/day it
  // still misses 16.67 L/day, even though the tank overflows.
  expect(budget(r, { ...p, tankOnly: true }).normal.gross).toBeCloseTo(
    (((100 - 1000 / 12) * 365) / 1000) * 3.13,
    8,
  )
  const enough = { ...p, drain: 1200, tankOnly: true }
  const full = analyse(null, enough)
  expect(full.total.spill).toBeGreaterThan(r.total.spill)
  expect(budget(full, enough).normal.gross).toBeCloseTo(0, 8)
})
it('charges only residual supply and upkeep in the annual comparison, with capital separate', () => {
  const p = { ...plan, costSource: 'farm' as const }
  for (const tankOnly of [false, true]) {
    const v = budget(profiles, { ...p, tankOnly })
    expect(v.normal.before).toBeCloseTo((tankOnly ? 35.5 : 36.5) * 3.13, 7)
    expect(v.normal.after).toBeCloseTo(25.5 * 3.13 + (tankOnly ? 20 : 0), 7)
    for (const row of [v.normal, v.lower]) expect(row.before - row.after).toBeCloseTo(row.net, 7)
  }
})

it('deducts installation once and includes every year of upkeep, even when savings are negative', () => {
  const actual = budget(profiles, { ...plan, tankOnly: false, cost: 400, price: 8, horizon: 5, upkeep: 10 })
  expect(actual.normal.balanceAtGoal).toBeCloseTo(5 * (11 * 8 - 10) - 400)
  expect(actual.normal.payback).toBeCloseTo(400 / 78)
  const loss = budget(profiles, { ...plan, tankOnly: false, cost: 400, price: 8, horizon: 5, upkeep: 100 })
  expect(loss.normal.balanceAtGoal).toBe(-460)
  expect(loss.normal.payback).toBeNull()
  expect(loss.lower.balanceAtGoal).toBeLessThan(loss.normal.balanceAtGoal)
})
