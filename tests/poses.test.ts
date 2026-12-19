import { it, expect } from 'vitest'
import { camelNeck, headPose } from '../src/components/sky/poses'

for (const phase of ['sunset', 'night', 'day'] as const) {
  for (const viewing of [true, false]) {
    it(phase + ' moves continuously in ' + (viewing ? 'landscape' : 'the planner'), () => {
      const samples = Array.from({ length: 1001 }, (_, i) => headPose(phase, i / 1000, viewing))
      expect(Math.max(...samples)).toBeLessThanOrEqual(1)
      expect(Math.min(...samples)).toBeGreaterThanOrEqual(0)
      expect(new Set(samples).size).toBeGreaterThan(80)
      const jumps = samples.slice(1).map((n, i) => Math.abs(n - samples[i]))
      expect(Math.max(...jumps)).toBeLessThan(0.011)
    })
  }
}
it('keeps the gazelle looking forward while walking, then lets it follow the flock', () => {
  expect(headPose('sunset', 3480 / 6500, true)).toBe(0)
  expect(headPose('sunset', 0.74, true)).toBe(1)
  expect(headPose('sunset', 1, true)).toBeCloseTo(0)
})
it('holds the muzzle at the pool through the final ripple and settles the resting camel', () => {
  for (const time of [1550, 2120, 2880, 4090]) expect(headPose('day', time / 5400, true)).toBe(1)
  expect(headPose('day', 1, true)).toBe(0)
  expect(headPose('night', 1, true)).toBe(1)
  for (const day of [false, true]) {
    const poses = Array.from({ length: 101 }, (_, i) => camelNeck(day, i / 100).outline)
    expect(new Set(poses).size).toBe(101)
    expect(poses.join('')).not.toMatch(/NaN|Infinity/)
    expect(new Set(poses.map((d) => d.split(' C')[0])).size).toBe(1)
  }
})
