import { lazy, type ComponentType } from 'react'

type Loader = () => Promise<{ default: ComponentType }>

const preloads: Array<() => Promise<unknown>> = []

/**
 * A page that ships in its own chunk. Once the chunk has arrived (by visiting or by
 * preloadPages) it renders straight away with no Suspense pause, so switching tabs never blanks.
 */
export function lazyPage(load: Loader, preload = true): ComponentType {
  let Loaded: ComponentType | null = null
  let pending: Promise<unknown> | null = null
  const fetchIt = () => (pending ??= load().then((m) => { Loaded = m.default }))
  const Lazy = lazy(() => fetchIt().then(() => ({ default: Loaded! })))
  if (preload) preloads.push(fetchIt)
  function Page() {
    const C = Loaded ?? Lazy
    return <C />
  }
  return Page
}

/** Fetch selected page chunks once the browser is idle. */
export function preloadPages() {
  const run = () => preloads.reduce<Promise<unknown>>((p, f) => p.then(f).catch(() => undefined), Promise.resolve())
  if ('requestIdleCallback' in window) window.requestIdleCallback(run, { timeout: 4000 })
  else setTimeout(run, 1500)
}
