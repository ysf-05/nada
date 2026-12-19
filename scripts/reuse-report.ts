import { readFileSync, readdirSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { analyse, baseline, pack } from '../src/model/hourly'
console.log(
  'site,days,reused_L_yr,well_L_yr,no_tank_L_yr,low_L_yr,high_L_yr,days_well_yr,fit_tank_L,holdout_ratio_pct',
)
for (const f of readdirSync('data/era5')
  .filter((f) => f.endsWith('.json.gz'))
  .sort()) {
  const file = JSON.parse(gunzipSync(readFileSync('data/era5/' + f)).toString())
  const raw = pack(file)
  const r = analyse(raw, baseline)
  if (!r.check || r.check.compared !== r.check.tank)
    throw Error('No distinct holdout for selected size at ' + file.site)
  console.log(
    [
      file.site,
      r.total.days,
      ...[
        r.used,
        r.total.well * r.annual,
        r.tanks[0].used,
        ...r.range!,
        r.total.backup * r.annual,
        r.check.tank,
      ].map(Math.round),
      (100 * r.check.ratio).toFixed(1),
    ].join(','),
  )
}
