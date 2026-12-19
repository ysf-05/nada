import { readFileSync, readdirSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { analyse, baseline, pack, supply, balance, weather } from '../src/model/hourly'
console.log(
  'site,days,reused_L_yr,well_L_yr,no_tank_L_yr,low_L_yr,high_L_yr,days_well_yr,fit_tank_L,holdout_ratio_pct',
)
for (const f of readdirSync('data/era5')
  .filter((f) => f.endsWith('.json.gz'))
  .sort()) {
  const file = JSON.parse(gunzipSync(readFileSync('data/era5/' + f)).toString())
  const raw = pack(file)
  const r = analyse(raw, baseline)
  const input = supply(weather(raw), baseline)
  // Select capacity on 2010–21 only, then reset storage and test on 2022–25.
  const split = (Date.UTC(2022, 0) - Date.UTC(2010, 0)) / 3600000
  const usage = (tank: number, train: boolean) =>
    balance(train ? input.subarray(0, split) : input.subarray(split), { ...baseline, tank }).used
  const max = r.tanks.at(-1)!.tank
  const target = 0.95 * usage(max, true)
  const choice = r.tanks.find((t) => usage(t.tank, true) >= target)!.tank
  console.log(
    [
      file.site,
      r.total.days,
      ...[r.used, r.total.well * r.annual, r.tanks[0].used, ...r.range!, r.total.backup * r.annual, choice].map(
        Math.round,
      ),
      ((100 * usage(choice, false)) / usage(max, false)).toFixed(1),
    ].join(','),
  )
}
