import { describe, expect, it } from 'vitest'
import worker, { validateReading } from './index'

describe('validateReading', () => {
  it('accepts the ESP32 payload and normalises ts', () => {
    const v = validateReading({ device_id: 'liwa-01', ts: 1797480000, grams: 612.4, rh: 71.2, temp_c: 18.3 })
    expect(typeof v).toBe('object')
    expect((v as { ts: string }).ts).toBe('2026-12-17T04:00:00.000Z')
  })
  it('rejects bad ids, missing grams and impossible RH', () => {
    expect(validateReading({ device_id: 'a b', ts: 1, grams: 1 })).toMatch(/device_id/)
    expect(validateReading({ device_id: 'a', ts: '2026-12-17T00:00Z' })).toMatch(/grams/)
    expect(validateReading({ device_id: 'a', ts: '2026-12-17T00:00Z', grams: 1, rh: 140 })).toMatch(/rh/)
  })
})

describe('auth', () => {
  it('refuses ingest without the key', async () => {
    const env = { DB: {} as never, INGEST_KEY: 'secret' }
    const res = await worker.fetch(new Request('https://x/api/ingest', { method: 'POST', body: '{}' }), env)
    expect(res.status).toBe(401)
  })
})
