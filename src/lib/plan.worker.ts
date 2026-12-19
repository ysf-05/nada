import { analyse, balance, supply, weather, endYear, type Plan } from '../model/hourly'

const cache = new Map<string, Promise<ArrayBuffer>>()
function load(id: string, base: string) {
  if (!cache.has(id))
    cache.set(
      id,
      fetch(base + 'hourly/' + id + '-' + endYear + '.bin')
        .then((res) => {
          if (!res.ok) throw Error('Unavailable')
          return res.arrayBuffer()
        })
        .catch((e) => {
          cache.delete(id)
          throw e
        }),
    )
  return cache.get(id)!
}
self.onmessage = async ({
  data,
}: {
  data: { id: string; key: string; p: Plan; map: boolean; base: string }
}) => {
  const { key, id, p, map, base } = data
  try {
    const raw = p.measured ? null : await load(id, base)
    const value = map ? balance(supply(weather(raw!), p), p).used : analyse(raw, p)
    self.postMessage({ key, value })
  } catch {
    cache.delete(id)
    self.postMessage({ key, value: null })
  }
}
