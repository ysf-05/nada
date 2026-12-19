function getScrollRatio() {
  const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight)
  if (maxScroll <= 1) return 0
  return Math.max(0, Math.min(1, window.scrollY / maxScroll))
}

// Keep the small planner cameos in sync with scroll without an idle frame loop.
export function onScrollProgress(draw: (ratio: number) => void) {
  let current = getScrollRatio(),
    target = current,
    request = 0,
    last = 0
  draw(current)
  function advance(time: number) {
    request = 0
    const dt = Math.max(1, Math.min(40, time - last))
    last = time
    const delta = target - current
    const limit = dt * 0.00135
    current += Math.sign(delta) * Math.min(limit, Math.abs(delta) * (1 - Math.exp(-dt / 85)))
    if (Math.abs(target - current) < 0.001) current = target
    draw(current)
    if (current !== target) request = requestAnimationFrame(advance)
  }
  function sync() {
    target = getScrollRatio()
    if (!request && target !== current) {
      last = performance.now()
      request = requestAnimationFrame(advance)
    }
  }
  const resize = new ResizeObserver(sync)
  resize.observe(document.documentElement)
  window.addEventListener('scroll', sync, { passive: true })
  window.addEventListener('resize', sync)
  return () => {
    cancelAnimationFrame(request)
    resize.disconnect()
    window.removeEventListener('resize', sync)
    window.removeEventListener('scroll', sync)
  }
}
