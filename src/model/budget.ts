import type { Analysis, Plan } from './hourly'

type Profiles = Pick<Analysis, 'used' | 'lower' | 'direct' | 'lowerDirect'>

// Both alternatives serve the same demand. Keep the comparator's clock fixed
// in the downside run, even when a different time would then be optimal.
export function budget(r: Profiles, p: Plan) {
  const hour = p.directHour < 0 ? r.direct.best : p.directHour
  const upgrade = p.tank > 0 && p.tankOnly
  const quote = upgrade ? p.tankCost : p.cost
  const upkeep = upgrade ? p.tankUpkeep : p.upkeep
  function evaluate(reused: number, direct: number) {
    const litres = reused - (upgrade ? direct : 0)
    const volume = Math.abs(litres) < 1e-7 ? 0 : litres / 1000
    const net = volume * p.price - upkeep
    const limit = Math.max(0, net * p.horizon)
    return {
      volume,
      net,
      limit,
      payback: net > 0 && quote > 0 ? quote / net : null,
      breakEven: volume > 0 && quote > 0 ? (quote / p.horizon + upkeep) / volume : null,
      fits: p.price > 0 && quote > 0 && quote <= limit,
    }
  }
  return {
    hour,
    upgrade,
    quote,
    upkeep,
    normal: evaluate(r.used, r.direct.used[hour]),
    lower: evaluate(r.lower, r.lowerDirect[hour]),
  }
}
