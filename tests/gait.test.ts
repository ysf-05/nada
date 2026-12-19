import { it, expect } from 'vitest'
import { foot, gait, limb } from '../src/components/sky/gait'

for (const walk of ['sunrise', 'sunset'] as const) {
  it(walk + ' keeps at least two supporting feet and planted toe positions stable', () => {
    const { direction, stride } = gait[walk]
    const previous: (number | undefined)[] = []
    let maxSlide = 0,
      minContact = 4
    for (let step = 0; step <= 400; step++) {
      const cycle = step / 200
      let contact = 0
      for (let leg = 0; leg < 4; leg++) {
        const { x, lift } = foot(walk, cycle, leg)
        if (lift > 1e-10) {
          previous[leg] = undefined
          continue
        }
        const ground = x + cycle * direction * stride
        if (previous[leg] !== undefined) maxSlide = Math.max(maxSlide, Math.abs(previous[leg]! - ground))
        previous[leg] = ground
        contact++
      }
      minContact = Math.min(minContact, contact)
    }
    expect(minContact).toBeGreaterThanOrEqual(2)
    expect(maxSlide).toBeLessThan(1e-7)
    for (let i = 0; i < 4; i++) expect(limb(walk, 2, 0, i)).toEqual(limb(walk, 0, 0, i))
  })
}
