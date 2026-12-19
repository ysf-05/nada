import { useEffect, useRef } from 'react'
import { wildlifeSrc } from './assets'

// The dawn illustration has a 720 × 720 artboard. Keep the painted head,
// torso and tail. Solve the four legs from the shoulders/hips to the sand.
const legs = [
  { x: 336, hind: false, offset: 0.5 },
  { x: 523, hind: true, offset: 0.56 },
  { x: 343, hind: false, offset: 0 },
  { x: 535, hind: true, offset: 0.06 },
]
const stride = 238
const stance = 0.62
const passes = 3
function legPath(index: number, cycle: number, bob: number) {
  const { x, hind, offset } = legs[index]
  const t = (cycle + offset) % 1
  const swing = Math.max(0, (t - stance) / (1 - stance))
  // The planted foot moves exactly opposite the body. During the swing,
  // lift the pad and bring it forward with zero vertical speed at touchdown.
  const reach = stride * stance
  const footX =
    x + (hind ? 9 : -8) + (t < stance ? stride * t - reach / 2 : (Math.cos(Math.PI * swing) * reach) / 2)
  const footY = 619 - (index < 2 ? 9 : 0) - bob - 31 * Math.sin(Math.PI * swing) ** 2
  const y = 350
  const dx = footX - x,
    dy = footY - y
  const length = Math.hypot(dx, dy)
  const bend = ((hind ? 1 : -1) * Math.sqrt(Math.max(0, 140 ** 2 - length ** 2 / 4))) / length
  const kx = x + dx * 0.5 + dy * bend,
    ky = y + dy * 0.5 - dx * bend
  // Rounded knee, tapered shin and a broad forward-facing foot pad.
  return `M${x - 30} ${y} Q${x - 24} ${y + 60} ${kx - 14} ${ky - 13}
    q-5 13 1 25 L${footX - 11} ${footY - 17}
    q-1 11 -18 21 q-17 13 10 14 l24 -1 q12 -1 8 -17
    L${kx + 12} ${ky + 13} q6 -13 3 -26
    Q${x + 22} ${y + 55} ${x + 29} ${y}Z`
}

export function DawnWalk({ filter }: { filter: string }) {
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = root.current!
    const paths = el.querySelectorAll('path')
    const body = el.querySelector('svg')!
    const start = performance.now()
    let task = 0,
      last = -Infinity
    function move(time: number) {
      // A short hold before moving, then ease into and out of the walk.
      const t = Math.min(1, Math.max(0, (time - start - 450) / 5400))
      if (t < 1) task = requestAnimationFrame(move)
      if (time - last < 1000 / 65 && t < 1) return
      last = time
      const cycle = passes * (t - (Math.sin(2 * Math.PI * t) * 0.35) / (2 * Math.PI))
      const bob = 3.8 * Math.sin(4 * Math.PI * cycle)
      el.style.transform = `translate3d(${(-cycle * stride) / 7.2}%,0,0)`
      body.style.transform = `translateY(${bob / 7.2}%)`
      paths.forEach((leg, i) => leg.setAttribute('d', legPath(i, cycle, bob)))
    }
    task = requestAnimationFrame(move)
    return () => cancelAnimationFrame(task)
  }, [])
  return (
    <div ref={root} className="dawn-walk">
      <div className="foot-shadow" />
      <svg viewBox="0 0 720 720" style={{ filter }}>
        {legs.map((leg, i) => (
          <path
            strokeWidth="5"
            strokeLinejoin="round"
            stroke={i < 2 ? '#372430' : '#4c3035'}
            key={leg.x}
            d={legPath(i, 0, 0)}
            fill={i < 2 ? '#372430' : '#4c3035'}
          />
        ))}
        <image
          width="720"
          height="720"
          href={wildlifeSrc('wildlife/camel-sunrise.png')}
          style={{ clipPath: 'polygon(0 0,100% 0,100% 61%,81% 61%,80% 52%,65% 54%,56% 56%,38% 53%,0 53%)' }}
        />
      </svg>
    </div>
  )
}

export function DuskFlock() {
  return (
    <div className="dusk-flock">
      {[0, 1, 2, 3, 4].map((i) => (
        <svg key={i} viewBox="0 0 60 28" style={{ animationDelay: -i * 0.21 + 's' }}>
          <path fill="currentColor" d="M0 4 Q16 1 30 16 Q43 1 60 4 Q43 6 31 22 L29 22 Q16 6 0 4" />
        </svg>
      ))}
    </div>
  )
}
