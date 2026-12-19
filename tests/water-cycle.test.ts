import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { expect, it } from 'vitest'
import { balance, baseline, waterCycles, days, hours, supply, pack, weather } from '../src/model/hourly'

it('averages capped hourly balances, never a synthetic mean inflow', () => {
  const input = new Float64Array(48)
  input[23] = 260
  const p = { ...baseline, start: 23, duration: 1, tank: 50 }
  const m = waterCycles(input, p).months[0]
  expect(m.count).toBe(2)
  expect(m.backup).toBe(1)
  expect(m.frames[0].stored).toBe(25)
  expect(m.frames[24]).toMatchObject({ demand: 100, used: 75, direct: 50, spill: 55, stored: 25 })
})
it('keeps overnight irrigation intact, excludes boundary fragments and includes the leap days', () => {
  const p = { ...baseline, start: 23, duration: 3, measured: true, acStart: 22, acHours: 1, drain: 75 }
  const cycles = waterCycles(supply(null, p), { ...p, measured: false })
  expect(cycles.start).toBe(2)
  expect(cycles.months.reduce((n, m) => n + m.count, 0)).toBe(days - 1)
  expect(cycles.months[1].count).toBe(16 * 28 + 4)
  for (const m of cycles.months) {
    expect(m.frames[21].stored).toBe(75)
    expect(m.frames[24]).toMatchObject({ direct: 0, stored: 0 })
    expect(m.frames[24].used).toBeCloseTo(75, 9)
    expect(m.backup).toBe(m.count)
  }
})
it('reconciles the trace with both independent balances at a midnight boundary', () => {
  const p = { ...baseline, start: 20, duration: 4, tank: 35 }
  const input = Float64Array.from({ length: hours }, (_, i) => (i % 73 < 20 ? 9 : 0))
  const { months } = waterCycles(input, p)
  const withTank = balance(input, p),
    withoutTank = balance(input, { ...p, tank: 0 })
  months.forEach(({ count, backup, frames }, i) => {
    expect(count).toBe(withTank.months[i].days)
    expect(backup).toBe(withTank.months[i].backup)
    expect(frames[24].direct * count).toBeCloseTo(withoutTank.months[i].used, 6)
    expect(frames[24].used * count).toBeCloseTo(withTank.months[i].used, 6)
    frames.slice(1).forEach((f, h) => {
      expect(frames[h].stored + f.inflow).toBeCloseTo(f.stored + f.draw + f.spill, 7)
      expect(f.stored).toBeLessThanOrEqual(p.tank)
    })
  })
})
it('previews storage without altering a zero tank plan and never invents water', () => {
  const p = { ...baseline, tank: 0 }
  const cycles = waterCycles(new Float64Array(48), p)
  expect(p.tank).toBe(0)
  expect(cycles.tank).toBe(200)
  expect(cycles.months[0].frames[24]).toMatchObject({ used: 0, direct: 0, demand: 100 })
})

it('replays Liwa dates selected by reuse rank with the same stock and draw as an independent daily run', () => {
  const input = supply(
    weather(pack(JSON.parse(gunzipSync(readFileSync('data/era5/liwa-village.json.gz')).toString()))),
    baseline,
  )
  const { months } = waterCycles(input, baseline)
  const july = months[6]
  expect(july.count).toBe(496)
  expect(july.backup).toBe(259)
  expect(july.frames[24].used - july.frames[24].direct).toBeCloseTo(62.25449, 4)
  const january = months[0].frames[24]
  expect(january.used - january.direct).toBeCloseTo(1.9, 1)
  const ranked = []
  let stock = 0
  for (let i = 0; i < input.length; i += 24) {
    let reused = 0
    for (let h = 0; h < 24; h++) {
      stock += input[i + h]
      if (h === 5 || h === 6) {
        const draw = Math.min(stock, 50)
        reused += draw
        stock -= draw
      }
      stock = Math.min(stock, 200)
      if (h === 6) {
        const date = Date.UTC(2010, 0, 1 + i / 24)
        if (new Date(date).getUTCMonth() === 6) ranked.push({ date, reused, stock })
      }
    }
  }
  ranked.sort((a, b) => a.reused - b.reused)
  for (const [example, index] of [
    [july.low!, 49],
    [july.high!, 446],
  ] as const) {
    const reference = ranked[index]
    expect(example.date).toBe(reference.date)
    expect(example.frames[24].used).toBeCloseTo(reference.reused, 8)
    expect(example.frames[24].stored).toBeCloseTo(reference.stock, 8)
  }
})

it('combines all months for a fixed drain instead of assigning seasonal weather to it', () => {
  const p = { ...baseline, measured: true }
  const { months } = waterCycles(supply(null, p), p)
  expect(months).toHaveLength(1)
  expect(months[0].count).toBe(days - 1)
  expect(months[0].low).toBeNull()
  expect(months[0].high).toBeNull()
  expect(months[0].frames[24].used).toBeCloseTo(40, 7)
})
