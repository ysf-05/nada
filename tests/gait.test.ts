import { it, expect } from 'vitest'
import { foot, gait, limb, trail } from '../src/components/sky/gait'

for (const walk of ['sunrise', 'sunset'] as const) {
  it(walk + ' leaves one fixed impression per foot at lift-off', () => {
    const { cycles, direction, stride } = gait[walk]
    const marks = trail(walk, cycles)
    expect(marks).toHaveLength(cycles * 4)
    expect(marks[0].release).toBeGreaterThanOrEqual(0)
    expect(marks.at(-1)!.release).toBeLessThan(cycles)
    for (const [i, mark] of marks.entries()) {
      const { x, y, leg, release } = mark
      if (i) expect(release).toBeGreaterThan(marks[i - 1].release)
      const before = release - 0.025
      const planted = foot(walk, before + 1, leg)
      expect(planted.lift).toBe(0)
      expect(x).toBeCloseTo(planted.x + direction * stride * before, 8)
      expect(y).toBe(planted.y)
      expect(foot(walk, release + 0.025, leg).lift).toBeGreaterThan(0)
    }
    expect(trail(walk, 1)).toEqual(marks.slice(0, 4))
  })

  it(walk + ' keeps at least two supporting feet and planted toe positions stable', () => {
    const { direction, stride } = gait[walk]
    const previous: (number | undefined)[] = []
    let maxSlide = 0,
      minContact = 4
    for (let step = 0; step <= gait[walk].cycles * 200; step++) {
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
