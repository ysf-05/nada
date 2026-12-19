import { describe, expect, it } from 'vitest'
import { replay } from '../src/model/reuse'
import { readFileSync, readdirSync } from 'node:fs'
import type { SiteYield } from '../src/lib/yieldData'

describe('published daily climate series', () => {
  for (const file of readdirSync('public/data/yield').filter((f) => f.endsWith('.json'))) {
    it(file + ' preserves volume, dates and the direction of each sensitivity', () => {
      const y: SiteYield = JSON.parse(readFileSync('public/data/yield/' + file, 'utf8'))
      for (const sc of Object.values(y.condensate.schedules)) {
        const calculate = (tank: number, scale = 1) =>
          replay(sc.dailyMid, y.from, scale, { tank, demand: 100, recovery: 80 })
        const r = calculate(200)
        expect(r.total.days).toBe((Date.parse(y.to) - Date.parse(y.from)) / 86400000 + 1)
        expect(r.total.used + r.total.well).toBeCloseTo(r.total.days * 100)
        expect(r.total.used + r.total.spill + r.stored).toBeCloseTo(r.total.captured)
        expect(r.displaced).toBeGreaterThanOrEqual(calculate(0).displaced)
        expect(r.displaced).toBeGreaterThanOrEqual(calculate(200, 0.75).displaced)
        expect(r.displaced).toBeLessThanOrEqual(36500)
      }
    })
  }
})
