import { expect, it } from 'vitest'
import { lineDelivery } from '../src/model/line'

it('estimates one existing line from applied depth or hourly emitters', () => {
  expect(lineDelivery('area', 20, 5, 6)).toBe(100)
  expect(lineDelivery('area', 12.5, 2.5, 1)).toBe(31.25)
  expect(lineDelivery('drip', 25, 2, 2)).toBe(100)
  expect(lineDelivery('drip', 25, 2, 3)).toBe(150)
})
it('rejects incomplete and out-of-bounds delivery inputs', () => {
  expect(lineDelivery('drip', 2.5, 3, 2)).toBeNull()
  expect(lineDelivery('area', 0, 10, 1)).toBeNull()
  expect(lineDelivery('area', NaN, 2, 2)).toBeNull()
  expect(lineDelivery('area', 100000, 11, 2)).toBeNull()
})
