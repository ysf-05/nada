import { expect, it } from 'vitest'
import { baseline, valid } from '../src/model/hourly'
import { surplus, saleDefaults } from '../src/model/surplus'
import { budget } from '../src/model/budget'
it('splits the cost of the displaced supply without assuming a posted buying price', () => {
  expect(surplus(1176, saleDefaults).gross).toBeCloseTo(4.60992, 6)
  expect(surplus(1176, { ...saleDefaults, buyer: 'villa' }).gross).toBeCloseTo(6.12108, 6)
  expect(surplus(1000, { ...saleDefaults, buyer: 'farm' }).price).toBeCloseTo(1.565)
  expect(surplus(1000, { ...saleDefaults, buyer: 'recycled' }).price).toBe(0.85)
})
it('uses only accepted overflow, deducts costs and retains losses', () => {
  const offer = { ...saleDefaults, buyer: 'offer' as const, saleShare: 50, saleOffer: 9, saleCosts: 10 }
  expect(surplus(2000, offer)).toMatchObject({ sold: 1000, gross: 9, net: -1, breakEven: 10 })
  expect(surplus(0, offer)).toMatchObject({ gross: 0, breakEven: null })
  expect(surplus(2000, { ...offer, saleShare: 0 })).toMatchObject({ gross: 0, breakEven: null })
  for (const saleShare of [-1, 101, NaN]) expect(valid({ ...baseline, saleShare })).toBe(false)
})
it('never adds hypothetical revenue to investment returns', () => {
  const r = { used: 1000, lower: 750, direct: { best: 0, used: [200] }, lowerDirect: [150] } as Parameters<
    typeof budget
  >[0]
  expect(budget(r, { ...baseline, buyer: 'offer', saleOffer: 100 })).toEqual(budget(r, baseline))
})
