// Reproduces the archived daily model and its proof files. The planner uses scripts/pack.ts.
// (public/data/yield/<site>.json) and runs the backtest fixed in docs/proof/RULES.md
// (public/data/proof.json and docs/proof/RESULTS.md).
//   npm run yield
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import {
  AWG_GEN_M1, AWG_RUN_KW, COIL_OFF_C, dailyAwgKwh, COOLING_ON_C, REF_FLOW_M3H, dailyAwg, dailyCondensate, decodeClimate, monthlyStats, nightlyTray, quantile, scorePlan, unitsFor,
  yearOf, type ClimateFile, type DailyValue, type MonthStats,
} from '../src/model/index'

const NEED = 100, TANK = 200 // RULES.md, test 1
const TRAIN = (y: number) => y >= 2010 && y <= 2023
const TEST_FROM = '2024-01-01'

const dir = 'data/era5'
if (!existsSync(dir)) throw new Error('no data/era5: run the "Fetch climate data" workflow first')
mkdirSync('public/data/yield', { recursive: true })

const r1 = (x: number) => Math.round(x * 10) / 10
const r3 = (x: number) => Math.round(x * 1000) / 1000
const roundMonths = (ms: MonthStats[], f: (x: number) => number) => ms.map((m) => ({
  month: m.month, days: m.days,
  p50: { low: f(m.p50.low), mid: f(m.p50.mid), high: f(m.p50.high) },
  p90: { low: f(m.p90.low), mid: f(m.p90.mid), high: f(m.p90.high) },
  mean: { low: f(m.mean.low), mid: f(m.mean.mid), high: f(m.mean.high) },
}))
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length

interface SiteProof {
  site: string
  grid: { lat: number; lon: number }
  testDays: number
  trainMeanLPerDay: number
  worstMonth: number
  worstMonthP90LPerDay: number
  testShareOfRated: number
  plans: { name: 'brochure' | 'average' | 'p90' | 'storage'; units: number | null; shortDays: number | null; tankEmptyDays: number | null }[]
  tray: { nights: number; perfectGainMedianPct: number; perfectGainMeanPct: number; totalGainPct: number; bestGainMedianPct: number; bestTotalGainPct: number }
}
let FROM = '', TO = ''
const proofs: SiteProof[] = []
const hidden: Record<string, unknown>[] = []

for (const f of readdirSync(dir).filter((x) => x.endsWith('.json.gz')).sort()) {
  const file = JSON.parse(gunzipSync(readFileSync(`${dir}/${f}`)).toString()) as ClimateFile
  const s = decodeClimate(file)
  const awg = dailyAwg(s)
  const nights = nightlyTray(s)
  const trayDaily: DailyValue[] = nights.map((n) => ({ date: n.date, v: n.litres }))

  // ---- per-site yield file for the app
  const out = {
    site: s.site,
    source: 'ERA5 reanalysis (Copernicus C3S) via Open-Meteo, CC BY 4.0; Thamad model',
    grid: { lat: s.lat, lon: s.lon },
    from: awg[0].date, to: awg.at(-1)!.date,
    awg: {
      unit: AWG_GEN_M1.name, ratedLPerDay: AWG_GEN_M1.ratedLPerDay,
      months: roundMonths(monthlyStats(awg), r1),
      /** mid-case litres per day, one per day from `from` (null = day skipped) */
      dailyMid: series(awg, (v) => Math.round(v.mid)),
      /** kWh per litre (mid case) by calendar month and over the whole record, from hours running */
      energy: energyPerLitre(awg, dailyAwgKwh(s)),
    },
    tray: {
      dryGelGrams: 100, areaM2: 0.04,
      /** litres of liquid per tray per night */
      months: roundMonths(monthlyStats(trayDaily), r3),
      dailyMidMl: series(trayDaily, (v) => Math.round(v.mid * 1000)),
    },
    condensate: {
      flowM3h: REF_FLOW_M3H, coolingOnC: COOLING_ON_C, coilOffC: COIL_OFF_C,
      schedules: Object.fromEntries((['allDay', 'day'] as const).map((sc) => {
        const daily = dailyCondensate(s, sc)
        /** litres per day per 1,000 m³/h of fresh air (mid case, one decimal; null = day skipped) */
        return [sc, { months: roundMonths(monthlyStats(daily), r1), dailyMid: series(daily, (v) => r1(v.mid)) }]
      })),
    },
  }
  FROM = out.from; TO = out.to
  writeFileSync(`public/data/yield/${s.site}.json`, JSON.stringify(out))
  hidden.push({
    site: s.site,
    awgMonthsMean: out.awg.months.map((m) => m.mean.mid),
    kwhPerL: out.awg.energy.kwhPerL,
    schedules: Object.fromEntries(Object.entries(out.condensate.schedules).map(([k, v]) => [k, v.months.map((m) => ({ month: m.month, mean: m.mean, p50: m.p50.mid, p90: m.p90.mid }))])),
  })

  // ---- backtest (RULES.md)
  const train = awg.filter((d) => TRAIN(yearOf(d.date)))
  const test = awg.filter((d) => d.date >= TEST_FROM).map((d) => d.v.mid)
  const trainMean = mean(train.map((d) => d.v.mid))
  const months = monthlyStats(awg, TRAIN)
  const worst = months.reduce((a, m) => (m.p90.mid < a.p90.mid ? m : a))
  const plan = (name: SiteProof['plans'][number]['name'], perUnit: number) => {
    const u = unitsFor(NEED, perUnit)
    if (!Number.isFinite(u)) return { name, units: null, shortDays: null, tankEmptyDays: null }
    const sc = scorePlan(test, u, NEED, TANK)
    return { name, units: u, shortDays: r3(sc.shortDays), tankEmptyDays: r3(sc.tankEmptyDays) }
  }
  const gains = nights.filter((n) => n.timer.mid > 0).map((n) => (n.perfect.mid / n.timer.mid - 1) * 100)
  const totP = nights.reduce((a, n) => a + n.perfect.mid, 0), totT = nights.reduce((a, n) => a + n.timer.mid, 0)
  const bestGains = nights.filter((n) => n.timer.mid > 0).map((n) => (n.best / n.timer.mid - 1) * 100)
  const totB = nights.reduce((a, n) => a + n.best, 0)
  proofs.push({
    site: s.site, grid: { lat: s.lat, lon: s.lon }, testDays: test.length,
    trainMeanLPerDay: r1(trainMean), worstMonth: worst.month, worstMonthP90LPerDay: r1(worst.p90.mid),
    testShareOfRated: r3(mean(test) / AWG_GEN_M1.ratedLPerDay),
    plans: [plan('brochure', AWG_GEN_M1.ratedLPerDay), plan('average', trainMean), plan('p90', worst.p90.mid), storagePlan(train.map((d) => d.v.mid), test)],
    tray: { nights: nights.length, perfectGainMedianPct: r1(quantile(gains, 0.5)), perfectGainMeanPct: r1(mean(gains)), totalGainPct: r1((totP / totT - 1) * 100), bestGainMedianPct: r1(quantile(bestGains, 0.5)), bestTotalGainPct: r1((totB / totT - 1) * 100) },
  })
  console.log(`${s.site}: ${awg.length} days, ${nights.length} nights`)
}

// Test 3 (RULES.md): fewest machines whose tank never ran empty in the training years
function storagePlan(trainMid: number[], test: number[]): SiteProof['plans'][number] {
  for (let u = 1; u <= 200; u++) {
    if (scorePlan(trainMid, u, NEED, TANK).tankEmptyDays === 0) {
      const sc = scorePlan(test, u, NEED, TANK)
      return { name: 'storage', units: u, shortDays: r3(sc.shortDays), tankEmptyDays: r3(sc.tankEmptyDays) }
    }
  }
  return { name: 'storage', units: null, shortDays: null, tankEmptyDays: null }
}

function energyPerLitre(litres: DailyValue[], kwh: DailyValue[]) {
  const sum = (xs: DailyValue[], m?: number) => xs.filter((x) => !m || +x.date.slice(5, 7) === m).reduce((a, x) => a + x.v.mid, 0)
  const ratio = (m?: number) => { const l = sum(litres, m); return l > 0 ? r3(sum(kwh, m) / l) : null }
  return { runKw: r3(AWG_RUN_KW), kwhPerL: ratio(), months: Array.from({ length: 12 }, (_, i) => ratio(i + 1)) }
}

function series(daily: DailyValue[], f: (v: DailyValue['v']) => number): (number | null)[] {
  const start = Date.parse(daily[0].date), end = Date.parse(daily.at(-1)!.date)
  const out: (number | null)[] = Array(Math.round((end - start) / 86400000) + 1).fill(null)
  for (const d of daily) out[Math.round((Date.parse(d.date) - start) / 86400000)] = f(d.v)
  return out
}

writeFileSync('public/data/hidden-water.json', JSON.stringify({
  note: 'AC condensate per 1,000 m³/h of fresh air (L/day by month, mean low/mid/high) and the GEN-M1 mean L/day by month, per site. Modelled.',
  flowM3h: REF_FLOW_M3H, coolingOnC: COOLING_ON_C, coilOffC: COIL_OFF_C, from: FROM, to: TO, sites: hidden,
}))

const proof = { rules: 'docs/proof/RULES.md', needLPerDay: NEED, tankLitres: TANK, train: '2010–2023', test: `${TEST_FROM} to end of record`, sites: proofs }
writeFileSync('public/data/proof.json', JSON.stringify(proof, null, 1))

const pct = (x: number | null) => (x === null ? 'n/a' : `${Math.round(x * 1000) / 10}%`)
const name = (n: string) => ({ brochure: 'Brochure', average: 'Average', p90: 'Thamad P90', storage: 'Thamad storage (Test 3)' })[n]
let md = `# Archived machine and tray results\n\nFor the current AC irrigation planner see [the hourly model](REUSE.md) and [nine-site results](reuse.csv).\n\nMade by \`npm run yield\` from \`data/era5/\`, following [RULES.md](RULES.md). All values are Modelled (ERA5 reanalysis + Thamad's models), mid case.\n\n`
md += `## Test 1: sizing a site that needs ${NEED} L/day (GEN-M1 machines, ${TANK} L tank), scored on held-out days\n\n`
md += `| Site | Test days | Output as share of rated | Plan | Machines | Days short | Days tank empty |\n|---|---|---|---|---|---|---|\n`
for (const p of proofs) for (const pl of p.plans) {
  md += `| ${p.site} | ${p.testDays} | ${pct(p.testShareOfRated)} | ${name(pl.name)} | ${pl.units ?? 'none enough'} | ${pct(pl.shortDays)} | ${pct(pl.tankEmptyDays)} |\n`
}
md += `\nTal Moreeb and Liwa Village fall in the same ERA5 grid cell (23.00° N, 53.75° E). Their rows differ because Open-Meteo adjusts temperature for each site's own elevation (125 m and 179 m), not because the weather data differ.\n\n## Test 2: forecasting vs a fixed 18:00 to 07:00 timer for a passive tray\n\n"Thamad's rule" is the app's sunset-to-peak rule fed the real weather. "Best window" tries every open and close hour between 15:00 and 09:00 with the real weather: no schedule that opens and closes the tray once a night can beat it.\n\n| Site | Nights | Thamad's rule: median gain | Thamad's rule: mean gain | Thamad's rule: gain in total water | Best window: median gain | Best window: gain in total water |\n|---|---|---|---|---|---|---|\n`
for (const p of proofs) md += `| ${p.site} | ${p.tray.nights} | ${p.tray.perfectGainMedianPct}% | ${p.tray.perfectGainMeanPct}% | ${p.tray.totalGainPct}% | ${p.tray.bestGainMedianPct}% | ${p.tray.bestTotalGainPct}% |\n`
writeFileSync('docs/proof/RESULTS.md', md)
console.log(md)
