import { buyers, saleDefaults } from './surplus'
import { costSources, farmFils, type CostSource } from './tariffs'
import { COOLING_ON_C } from './condensate'

export const startYear = 2010
export const endYear = 2025 // complete years only
export const days = (Date.UTC(endYear + 1, 0) - Date.UTC(startYear, 0)) / 86400000
export const hours = days * 24
export const calendar = Array.from({ length: days }, (_, i) => {
  const date = new Date(Date.UTC(startYear, 0, i + 1))
  return { year: date.getUTCFullYear() - startYear, month: date.getUTCMonth() }
})

// Pricing and the no-tank comparator never change the simulated inflow.
export const budgetDefaults = {
  ...saleDefaults,
  costSource: 'well' as CostSource,
  billRate: 0,
  pumpKwh: 0,
  powerFils: farmFils,
  price: 0,
  cost: 0,
  upkeep: 0,
  tankCost: 0,
  tankUpkeep: 0,
  horizon: 5,
  directHour: -1, // follow the highest-overlap schedule until explicitly pinned
  tankOnly: false,
}

export const baseline = {
  demand: 100,
  tank: 200,
  start: 5,
  duration: 2,
  acStart: 0,
  acHours: 24,
  flow: 1000,
  recovery: 80,
  drain: 40,
  measured: false,
  ...budgetDefaults,
}
// Preserve custom comparisons after the operator tries a suggested alternative.
export type Plan = typeof baseline & { enteredTank?: number; enteredStart?: number }
export const limits = {
  demand: [1, 1000000],
  tank: [0, 1000000],
  start: [0, 23],
  duration: [1, 24],
  acStart: [0, 23],
  acHours: [1, 24],
  flow: [0, 1000000],
  recovery: [0, 100],
  drain: [0, 1000000],
  saleShare: [0, 100],
  saleOffer: [0, 1000000],
  saleCosts: [0, 100000000],
  billRate: [0, 1000000],
  pumpKwh: [0, 1000000],
  powerFils: [0, 1000000],
  price: [0, 1000000],
  cost: [0, 100000000],
  upkeep: [0, 1000000],
  tankCost: [0, 100000000],
  tankUpkeep: [0, 1000000],
  horizon: [1, 20],
  directHour: [-1, 23],
} as const
export function valid(p: Plan) {
  return (
    p &&
    typeof p.measured === 'boolean' &&
    typeof p.tankOnly === 'boolean' &&
    costSources.includes(p.costSource) &&
    buyers.includes(p.buyer) &&
    (p.enteredStart === undefined ||
      (Number.isInteger(p.enteredStart) && p.enteredStart >= 0 && p.enteredStart <= 23)) &&
    (p.enteredTank === undefined ||
      (Number.isFinite(p.enteredTank) && p.enteredTank >= 0 && p.enteredTank <= limits.tank[1])) &&
    Object.entries(limits).every(([key, [min, max]]) => {
      const n = p[key as keyof typeof limits]
      return Number.isFinite(n) && n >= min && n <= max && (max > 24 || Number.isInteger(n))
    })
  )
}

// ASHRAE Fundamentals ch. 1, ideal-gas relations. Actual inlet volume, dry-air mass.
// Pressure varies with site elevation (standard atmosphere), not day-to-day weather.
export const pressure = (m: number) => 101325 * (1 - 2.25577e-5 * m) ** 5.2559
// Saturation over liquid water, ASHRAE Fundamentals SI, equation 6.
// Inlet and coil temperatures in this model are above the triple point.
export function saturation(temp: number) {
  const k = temp + 273.15
  return Math.exp(
    -5800.2206 / k +
      1.3914993 -
      0.048640239 * k +
      0.000041764768 * k * k -
      1.4452093e-8 * k ** 3 +
      6.5459673 * Math.log(k),
  )
}
export function coilYield(temp: number, rh: number, pa: number, coil = 11) {
  if (temp < COOLING_ON_C) return 0
  const vapour = (saturation(temp) * rh) / 100
  const exit = saturation(coil)
  if (vapour <= exit) return 0
  const dryMass = (1000 * (pa - vapour)) / (287.042 * (temp + 273.15))
  return dryMass * 0.621945 * (vapour / (pa - vapour) - exit / (pa - exit))
}

// Exact encoding for this archive's tenths of °C and integer %RH. Reject gaps,
// incomplete records and invalid sensor values instead of interpreting them as dry.
export function pack(f: {
  start: string
  tz: string
  elevation: number
  hours: number
  temp10: (number | null)[]
  rh: (number | null)[]
}) {
  if (
    f.start !== startYear + '-01-01T00:00' ||
    f.tz !== 'Asia/Dubai' ||
    f.hours < hours ||
    f.temp10.length !== f.hours ||
    f.rh.length !== f.hours ||
    !Number.isInteger(f.elevation) ||
    f.elevation < 0 ||
    f.elevation > 5000
  )
    throw Error('Unexpected ERA5 metadata')
  const out = new DataView(new ArrayBuffer(4 + hours * 2))
  out.setUint16(0, endYear, true)
  out.setUint16(2, f.elevation, true)
  for (let i = 0; i < hours; i++) {
    const t = f.temp10[i],
      r = f.rh[i]
    if (
      t == null ||
      r == null ||
      !Number.isInteger(t) ||
      !Number.isInteger(r) ||
      t < 0 ||
      t > 640 ||
      r < 0 ||
      r > 100
    )
      throw Error('Invalid hour ' + i)
    out.setUint16(4 + i * 2, t * 101 + r, true)
  }
  return out.buffer
}
export function weather(raw: ArrayBuffer, coil = 11) {
  const data = new DataView(raw)
  if (data.byteLength !== 4 + hours * 2 || data.getUint16(0, true) !== endYear)
    throw Error('Wrong climate release')
  const pa = pressure(data.getUint16(2, true))
  const table = new Float64Array(65536).fill(-1)
  const out = new Float64Array(hours)
  for (let i = 0; i < hours; i++) {
    const v = data.getUint16(4 + i * 2, true)
    if (table[v] < 0) table[v] = coilYield(Math.floor(v / 101) / 10, v % 101, pa, coil)
    out[i] = table[v]
  }
  return out
}

const windowOn = (h: number, start: number, length: number) => (h + 24 - start) % 24 < length
export function supply(w: Float64Array | null, p: Plan) {
  if (!valid(p) || (!p.measured && w?.length !== hours)) throw Error('Bad inputs')
  const out = new Float64Array(hours)
  const factor = ((p.flow / 1000) * p.recovery) / 100
  for (let i = 0; i < hours; i++)
    if (windowOn(i % 24, p.acStart, p.acHours)) out[i] = p.measured ? p.drain / p.acHours : w![i] * factor
  return out
}
const period = () => ({ days: 0, captured: 0, used: 0, well: 0, spill: 0, backup: 0 })
type RecordHour = (
  index: number,
  flow: number,
  need: number,
  draw: number,
  stock: number,
  spill: number,
) => void
export function balance(input: Float64Array, p: Plan, record?: RecordHour) {
  if (!valid(p) || !input.length || input.length % 24 || input.length > hours) throw Error('Incomplete days')
  const total = period(),
    months = Array.from({ length: 12 }, period),
    years = Array.from({ length: endYear - startYear + 1 }, period)
  const need = Array.from({ length: 24 }, (_, h) =>
    windowOn(h, p.start, p.duration) ? p.demand / p.duration : 0,
  )
  let stock = 0
  for (let i = 0; i < input.length; i += 24) {
    let captured = 0,
      used = 0,
      spill = 0
    for (let h = 0; h < 24; h++) {
      const flow = input[i + h]
      captured += flow
      const available = stock + flow
      const draw = Math.min(available, need[h])
      used += draw
      stock = Math.min(p.tank, available - draw)
      spill += available - draw - stock
      if (record) record(i + h, flow, need[h], draw, stock, available - draw - stock)
    }
    const { month, year } = calendar[i / 24]
    const well = Math.max(0, p.demand - used)
    for (const row of [total, months[month], years[year]]) {
      row.days++
      row.captured += captured
      row.used += used
      row.well += well
      row.spill += spill
      if (well > 1e-7) row.backup++
    }
  }
  const annual = 365 / total.days
  return {
    months,
    years,
    stock,
    total,
    annual,
    used: total.used * annual,
    coverage: total.used / total.days / p.demand,
  }
}
// Without a tank, each hour is independent. Cap the inflow *before*
// grouping by local hour. This lets us scan all 24 schedules in one pass.
export function directReuse(input: Float64Array, p: Plan) {
  if (!input.length || input.length % 24 || !valid(p)) throw Error('Incomplete direct comparison')
  const perHour = new Float64Array(24)
  const demand = p.demand / p.duration
  for (let i = 0; i < input.length; i++) perHour[i % 24] += Math.min(input[i], demand)
  const used = Array.from({ length: 24 }, (_, start) => {
    let total = 0
    for (let h = 0; h < p.duration; h++) total += perHour[(start + h) % 24]
    return (total * 365) / (input.length / 24)
  })
  // A tie keeps the operator's current hour.
  const best = used.reduce((best, v, h) => (v > used[best] + 1e-7 ? h : best), p.start)
  return { used, best }
}

// Align 24-hour cycles on the END of irrigation so a night crossing midnight
// stays intact. Group by the date of the last watering hour. Start/end fragments
// still affect carry-over, but only complete cycles contribute to the means.
export function waterCycles(input: Float64Array, p: Plan) {
  const start = (p.start + p.duration) % 24
  const tank = p.tank || Math.min(2 * p.demand, limits.tank[1])
  const newRows = () =>
    Array.from({ length: 24 }, () => ({ captured: 0, direct: 0, used: 0, stock: 0, spill: 0 }))
  type Cycle = { last: number; opening: number; shortfall: number }
  // A repeated drain input has one all-season profile.
  const months = Array.from({ length: p.measured ? 1 : 12 }, () => ({
    cycles: [] as Cycle[],
    opening: 0,
    rows: newRows(),
  }))
  // Keep stock locally in the worker so a ranked day retains its actual
  // carry-in. Only two dated examples per month travel to the interface.
  const stocks = new Float64Array(input.length + 1)
  let shortfall = 0
  balance(input, { ...p, tank }, (index, flow, need, draw, stock, spill) => {
    stocks[index + 1] = stock
    const h = (index - start) % 24
    const last = index - h + 23
    if (index < start || last >= input.length) return
    const m = months[p.measured ? 0 : calendar[Math.floor(last / 24)].month]
    if (h === 0) {
      shortfall = 0
      m.opening += stocks[index]
    }
    shortfall += need - draw
    if (h === 23) m.cycles.push({ last, opening: stocks[last - 23], shortfall })
    const row = m.rows[h]
    row.captured += flow
    row.direct += Math.min(flow, need)
    row.used += draw
    row.stock += stock
    row.spill += spill
  })

  function trace(rows: ReturnType<typeof newRows>, opening: number, divisor: number) {
    let demand = 0,
      direct = 0,
      used = 0
    const frames = rows.map((row, h) => {
      if (h >= 24 - p.duration) demand += p.demand / p.duration
      direct += row.direct / divisor
      used += row.used / divisor
      return {
        demand,
        direct,
        used,
        stored: row.stock / divisor,
        inflow: row.captured / divisor,
        draw: row.used / divisor,
        spill: row.spill / divisor,
      }
    })
    frames.unshift({ demand: 0, direct: 0, used: 0, stored: opening / divisor, inflow: 0, draw: 0, spill: 0 })
    return frames
  }

  function example({ last, opening }: Cycle) {
    const rows = newRows()
    for (let h = 0; h < 24; h++) {
      const i = last - 23 + h
      const need = h >= 24 - p.duration ? p.demand / p.duration : 0
      const available = stocks[i] + input[i]
      const used = Math.min(available, need)
      rows[h] = {
        captured: input[i],
        direct: Math.min(input[i], need),
        used,
        stock: stocks[i + 1],
        spill: available - used - stocks[i + 1],
      }
    }
    return { date: Date.UTC(startYear, 0, 1 + Math.floor(last / 24)), frames: trace(rows, opening, 1) }
  }
  return {
    start,
    tank,
    months: months.map(({ cycles, opening, rows }) => {
      const count = cycles.length
      // Nearest-rank percentiles of reuse, with chronological ties.
      const ranked = !p.measured && count ? cycles.sort((a, b) => b.shortfall - a.shortfall) : null
      return {
        count,
        backup: cycles.filter((c) => c.shortfall > 1e-7).length,
        frames: trace(rows, opening, count || 1),
        low: ranked ? example(ranked[Math.ceil(count * 0.1) - 1]) : null,
        high: ranked ? example(ranked[Math.ceil(count * 0.9) - 1]) : null,
      }
    }),
  }
}

export function analyse(raw: ArrayBuffer | null, p: Plan) {
  const at = (coil: number) => supply(p.measured ? null : weather(raw!, coil), p)
  const input = at(11)
  const result = balance(input, p)
  const compare = (settings: Partial<Plan>) => balance(input, { ...p, ...settings }).used
  const times = [...new Set([5, 7, 17, 19, p.start, p.enteredStart ?? p.start])]
    .sort((a, b) => a - b)
    .map((start) => ({ start, used: compare({ start }) }))
  const sizes = [
    // Keep even the derived comparisons within the range accepted by the inputs.
    ...new Set(
      [
        0,
        0.25 * p.demand,
        0.5 * p.demand,
        p.demand,
        2 * p.demand,
        5 * p.demand,
        p.tank,
        p.enteredTank ?? p.tank,
      ].map((tank) => Math.min(tank, limits.tank[1])),
    ),
  ].sort((a, b) => a - b)
  // Reuse the prefix of each causal simulation to choose a size. Later inflows
  // cannot affect the first 12 years, and the test starts from empty storage.
  const tanks = sizes.map((tank) => {
    const run = tank === p.tank ? result : balance(input, { ...p, tank })
    const early = run.years.slice(0, 2022 - startYear).reduce((sum, y) => sum + y.used, 0)
    return { tank, used: run.used, early }
  })
  const check = () => {
    const reference = tanks.at(-1)!
    if (p.measured || reference.early <= 0) return null
    const choice = tanks.find((t) => t.early >= 0.95 * reference.early)!
    const later = input.subarray((Date.UTC(2022, 0) - Date.UTC(startYear, 0)) / 3600000)
    const test = (tank: number) => balance(later, { ...p, tank }).used
    const maxUsed = test(reference.tank)
    if (maxUsed <= 0) return null
    // If no smaller tank passed, test the nearest smaller option instead
    // of reporting a trivially perfect comparison of a tank with itself.
    const compared = choice === reference ? tanks.at(-2)!.tank : choice.tank
    const used = test(compared)
    return { tank: choice.tank, compared, reference: reference.tank, used, maxUsed, ratio: used / maxUsed }
  }
  const target = tanks.at(-1)!.used * 0.95
  const smallest = tanks.find((r) => r.used >= target)!
  const best = times.reduce((a, b) => (b.used > a.used + 0.5 ? b : a), times.find((r) => r.start === p.start)!)
  const range = p.measured ? null : [balance(at(13), p).used, balance(at(9), p).used]
  const reduced = input.map((v) => v * 0.75)
  const lower = balance(reduced, p).used
  return {
    ...result,
    times,
    tanks,
    smallest,
    best,
    range,
    lower,
    direct: directReuse(input, p),
    lowerDirect: directReuse(reduced, p).used,
    cycles: waterCycles(input, p),
    check: check(),
  }
}
export type Analysis = ReturnType<typeof analyse>
