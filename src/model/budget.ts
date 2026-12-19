import type { Analysis, Plan } from './hourly'

import { utilityRates } from './tariffs'

export function avoidedRate(p: Plan) {
  switch (p.costSource) {
    case 'well':
      return p.price
    case 'pump':
      return (p.pumpKwh * p.powerFils) / 100
    case 'bill':
      return p.billRate
    default:
      return utilityRates[p.costSource]
  }
}

type Profiles = Pick<Analysis, 'used' | 'lower' | 'direct' | 'lowerDirect'>

// Both alternatives serve the same demand. Keep the comparator's clock fixed
// in the downside run, even when a different time would then be optimal.
export function budget(r: Profiles, p: Plan) {
  const price = avoidedRate(p)
  const purchased = p.costSource !== 'well' && p.costSource !== 'pump'
  const hour = p.directHour < 0 ? r.direct.best : p.directHour
  const upgrade = p.tank > 0 && p.tankOnly
  const quote = upgrade ? p.tankCost : p.cost
  const upkeep = upgrade ? p.tankUpkeep : p.upkeep
  function evaluate(reused: number, direct: number) {
    const litres = reused - (upgrade ? direct : 0)
    const volume = Math.abs(litres) < 1e-7 ? 0 : litres / 1000
    const annualDemand = p.demand * 365
    const before = (Math.max(0, annualDemand - (upgrade ? direct : 0)) * price) / 1000
    const after = (Math.max(0, annualDemand - reused) * price) / 1000 + upkeep
    const gross = volume * price
    const net = gross - upkeep
    const limit = Math.max(0, net * p.horizon)
    return {
      volume,
      before,
      after,
      gross,
      net,
      limit,
      balanceAtGoal: net * p.horizon - quote,
      payback: net > 0 && quote > 0 ? quote / net : null,
      breakEven: volume > 0 && quote > 0 ? (quote / p.horizon + upkeep) / volume : null,
      fits: price > 0 && quote > 0 && quote <= limit,
    }
  }
  return {
    price,
    purchased,
    hour,
    upgrade,
    quote,
    upkeep,
    normal: evaluate(r.used, r.direct.used[hour]),
    lower: evaluate(r.lower, r.lowerDirect[hour]),
  }
}
