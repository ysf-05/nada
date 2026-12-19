// Reproduce the same scenario shown on first visit, using the exact deployed daily series.
import { readFileSync, readdirSync } from 'node:fs'
import { example, replay } from '../src/model/reuse'
import type { SiteYield } from '../src/lib/yieldData'

console.log(
  'climate_grid,days,baseline_L_yr,ac_reused_L_yr,well_L_yr,no_tank_reused_L_yr,lower_yield_reused_L_yr,backup_days_yr',
)
for (const file of readdirSync('public/data/yield')
  .filter((x) => x.endsWith('.json'))
  .sort()) {
  const y: SiteYield = JSON.parse(readFileSync('public/data/yield/' + file, 'utf8'))
  const run = (tank: number, scale = 1) =>
    replay(y.condensate.schedules.allDay.dailyMid, y.from, scale, { ...example, tank })
  const r = run(example.tank)
  console.log(
    [
      y.site,
      r.total.days,
      365 * example.demand,
      Math.round(r.displaced),
      Math.round(r.total.well * r.annual),
      Math.round(run(0).displaced),
      Math.round(run(example.tank, 0.75).displaced),
      Math.ceil(r.total.backupDays * r.annual),
    ].join(','),
  )
}
