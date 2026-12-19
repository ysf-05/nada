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
