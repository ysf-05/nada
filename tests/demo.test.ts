// Reproduce the public walkthrough from the bundled Liwa record, without
// importing a precomputed result or fetching anything from the live site.
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { expect, it } from 'vitest'
import { analyse, balance, baseline, pack } from '../src/model/hourly'
import { budget } from '../src/model/budget'
import { observed } from '../src/model/reuse'

const raw = pack(JSON.parse(gunzipSync(readFileSync('data/era5/liwa-village.json.gz')).toString()))
const liwa = analyse(raw, baseline)

it('00:11 | the same line needs 27.6 L/day from the well in July and 98.1 in January', () => {
  const daily = (month: number) => {
    const m = liwa.months[month]
    return (m.well / m.days).toFixed(1)
  }
  expect([daily(6), daily(0)]).toEqual(['27.6', '98.1'])
})

it('00:22 | storage changes the source of the water while annual demand stays at 36,500 L', () => {
  expect(baseline).toMatchObject({ demand: 100, tank: 200, start: 5, duration: 2 })
  const noTank = analyse(raw, { ...baseline, tank: 0 })
  for (const run of [noTank, liwa]) {
    expect(run.used + run.total.well * run.annual).toBeCloseTo(36500, 6)
    expect(run.total.captured).toBeCloseTo(run.total.used + run.total.spill + run.stock, 5)
  }
  expect([noTank.used, liwa.used].map(Math.round)).toEqual([1701, 13155])
  expect((100 * liwa.coverage).toFixed(1)).toBe('36.0')
})

it('00:43 | the two July replays are selected from 496 cycles, 259 of which need the well', () => {
  const july = liwa.cycles.months[6]
  expect([july.count, july.backup]).toEqual([496, 259])
  const cases = [july.high!, july.low!].map(({ date, frames }) => [
    new Date(date).toISOString().slice(0, 10),
    (baseline.demand - frames[24].used).toFixed(1),
  ])
  expect(cases).toEqual([['2022-07-25', '0.0'], ['2015-07-05', '80.7']])
})

it('01:00 | an AED 400 quote misses the five-year target with 25% less collection, AED 300 passes', () => {
  expect(liwa.direct.best).toBe(8)
  expect(Math.round(liwa.direct.used[8])).toBe(1752)
  const quotes = [400, 300].map((tankCost) => {
    const plan = { ...baseline, tankOnly: true, price: 8, tankCost, tankUpkeep: 0, horizon: 5 }
    const { normal, lower } = budget(liwa, plan)
    return [normal.payback?.toFixed(2), lower.payback?.toFixed(2), normal.fits, lower.fits]
  })
  expect(quotes).toEqual([['4.38', '5.41', true, false], ['3.29', '4.05', true, true]])
})

it('01:20 | the log starts empty and limits attribution to delivered AC water', () => {
  expect(observed([])).toEqual({ net: 0, bounded: 0 })
  // Synthetic test fixture only. A change in pumping can have multiple causes.
  expect(observed([{ date: '2025-07-01', before: 100, after: 60, reused: 25 }]))
    .toEqual({ net: 40, bounded: 25 })
})

it('control | zero collection means zero displacement even with a tank', () => {
  const dry = analyse(raw, { ...baseline, recovery: 0 })
  expect(dry.used).toBe(0)
  expect(dry.total.well * dry.annual).toBeCloseTo(36500, 6)
})

it('control | water collected at noon can only serve the next morning', () => {
  const input = new Float64Array(48)
  input[12] = 60
  const withTank = balance(input, baseline)
  const direct = balance(input, { ...baseline, tank: 0 })
  expect(withTank.total).toMatchObject({ used: 60, well: 140, spill: 0 })
  expect(direct.total).toMatchObject({ used: 0, well: 200, spill: 60 })
})
