import { limits } from './hourly'

// Estimate existing gross delivery for a single line. 1 mm over 1 m² = 1 L.
export function lineDelivery(mode: 'area' | 'drip', quantity: number, rate: number, duration: number) {
  if (!Number.isFinite(quantity) || !Number.isFinite(rate) || quantity <= 0 || rate <= 0) return null
  if (
    mode === 'drip' &&
    (!Number.isInteger(quantity) || !Number.isInteger(duration) || duration < 1 || duration > 24)
  )
    return null
  const litres = quantity * rate * (mode === 'drip' ? duration : 1)
  if (litres < limits.demand[0] || litres > limits.demand[1]) return null
  return Math.round(litres * 100) / 100
}
