import { afterEach, beforeEach, expect, it, vi } from 'vitest'

const requests: { src: string; fetchPriority: string }[] = []
const decode = vi.fn()

beforeEach(() => {
  vi.resetModules()
  vi.useFakeTimers()
  requests.length = 0
  decode.mockReset().mockResolvedValue(undefined)
  vi.stubGlobal('window', {
    innerWidth: 375,
    innerHeight: 800,
    setTimeout,
    clearTimeout,
    removeEventListener: vi.fn(),
  })
  vi.stubGlobal('document', { readyState: 'complete', hidden: false })
  vi.stubGlobal('navigator', {})
  vi.stubGlobal(
    'Image',
    class {
      src = ''
      fetchPriority = ''
      decode() {
        requests.push(this)
        return decode()
      }
    },
  )
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

it('promotes a pending sky on intent without requesting the painting or its poses twice', async () => {
  const { warmPhase } = await import('../src/components/sky/assets')
  const frames = ['wildlife/camel-day.png']
  await Promise.all([warmPhase('day', frames, 'low'), warmPhase('day', frames, 'high')])
  expect(requests.map((r) => r.fetchPriority)).toEqual(['high', 'high'])
  expect(requests[0].src).toContain('day-960.webp')
})

it('retries an unsuccessful image without blocking other images', async () => {
  const { warmPhase } = await import('../src/components/sky/assets')
  decode.mockRejectedValueOnce(new Error('Offline'))
  const frames = ['wildlife/camel-night.png']
  expect(await warmPhase('night', frames, 'low')).toEqual([false, true])
  expect(await warmPhase('night', frames, 'high')).toEqual([true, true])
  expect(requests).toHaveLength(3)
})

it('stops the speculative queue on teardown and skips data-saving connections', async () => {
  const { warmOtherSkies } = await import('../src/components/sky/assets')
  warmOtherSkies(['sunrise', 'night'], () => [])?.()
  vi.stubGlobal('navigator', { connection: { saveData: true } })
  warmOtherSkies(['day'], () => [])
  vi.stubGlobal('navigator', { connection: { effectiveType: '2g' } })
  warmOtherSkies(['sunset'], () => [])
  await vi.runAllTimersAsync()
  expect(requests).toHaveLength(0)
})
