import type { Plan } from './hourly'
import { utilityRates } from './tariffs'

// Buyer-side reference costs only. No observed bids for AC condensate.
export const alternatives = { ...utilityRates, villa: 10.41 }
export const buyers = ['commercial', 'villa', 'farm', 'recycled', 'offer'] as const
export type Buyer = (typeof buyers)[number]
export const saleDefaults = {
  buyer: 'commercial' as Buyer,
  saleShare: 100,
  saleOffer: 0,
  saleCosts: 0,
}
export function surplus(overflowL: number, p: Pick<Plan, keyof typeof saleDefaults>) {
  const reference = p.buyer === 'offer' ? null : alternatives[p.buyer]
  // An illustrative equal split of avoided expenditure, never a market forecast.
  const price = reference === null ? p.saleOffer : reference / 2
  const sold = (Math.max(0, overflowL) * p.saleShare) / 100
  const gross = (sold / 1000) * price
  return {
    sold,
    price,
    reference,
    gross,
    net: gross - p.saleCosts,
    breakEven: sold > 0 ? (p.saleCosts * 1000) / sold : null,
  }
}
