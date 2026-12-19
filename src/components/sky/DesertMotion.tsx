import { useEffect, useId, useRef } from 'react'
import { wildlifeSrc } from './assets'
import { foot, gait, limb, type Walk } from './gait'

const legs = [0, 1, 2, 3]
const bodies = {
  sunrise: {
    outline:
      'M0 0H720V439H582L577 383 Q550 407 517 389 Q494 371 465 382 Q398 416 350 404 Q314 398 270 362 L0 410Z',
    paint: '#4c3035',
    rim: '#9d6860',
    far: '#382431',
    frame: 'camel-sunrise',
  },
  sunset: {
    outline: 'M0 0H720V390H482 Q456 434 410 430 Q330 443 229 423 Q171 420 164 383 L0 366Z',
    paint: '#3c2429',
    rim: '#976653',
    far: '#2b1b23',
    frame: 'gazelle-sunset',
  },
}

export function DesertWalk({ walk, filter }: { walk: Walk; filter: string }) {
  const root = useRef<HTMLDivElement>(null)
  const id = useId().replace(/:/g, '')
  const spec = bodies[walk]
  const { direction, stride, duration } = gait[walk]
  useEffect(() => {
    const el = root.current!
    const body = el.querySelector('g')!
    const paths = el.querySelectorAll('[data-leg]')
    const shadows = el.querySelectorAll('ellipse')
    const glance = el.querySelector('[data-glance]')
    const resting = body.querySelector('image')!
    function turn(look: boolean) {
      if (!glance) return
      resting.setAttribute('visibility', look ? 'hidden' : 'visible')
      glance.setAttribute('visibility', look ? 'visible' : 'hidden')
    }
    const start = performance.now()
    let task = 0
    function move(time: number) {
      const elapsed = time - start
      const t = Math.min(1, Math.max(0, (elapsed - 350) / duration))
      // Ease at the ends with a constant speed through the middle.
      const ramp = 0.16
      const progress =
        t < ramp ? (t * t) / (2 * ramp) : t > 1 - ramp ? 1 - ramp - (1 - t) ** 2 / (2 * ramp) : t - ramp / 2
      const cycle = (2 * progress) / (1 - ramp)
      const bob = (walk === 'sunrise' ? 4 : 2.5) * Math.sin(4 * Math.PI * cycle)
      el.style.transform = `translate3d(${(direction * cycle * stride) / 7.2}%,0,0)`
      body.setAttribute('transform', `translate(0 ${bob})`)
      paths.forEach((leg, i) => {
        leg.setAttribute('d', limb(walk, cycle, bob, i))
        const { x, lift, far } = foot(walk, cycle, i)
        shadows[i].setAttribute('cx', String(x + direction * 5))
        shadows[i].setAttribute('opacity', String((far ? 0.33 : 0.49) * (1 - lift)))
      })
      if (t < 1) task = requestAnimationFrame(move)
    }
    // The gazelle stops and looks towards the passing flock.
    const up = window.setTimeout(() => turn(true), duration + 400)
    const down = window.setTimeout(() => turn(false), duration + 2180)
    task = requestAnimationFrame(move)
    return () => {
      cancelAnimationFrame(task)
      clearTimeout(up)
      clearTimeout(down)
    }
  }, [walk, duration, direction, stride])
  return (
    <div className={'desert-walk ' + (walk === 'sunrise' ? 'dawn-walk' : 'dusk-walk')} ref={root}>
      <svg viewBox="0 0 720 720" style={{ filter }}>
        <defs>
          <clipPath id={id + '-body'}>
            <path d={spec.outline} />
          </clipPath>
          <linearGradient id={id + '-edge'}>
            <stop offset="0" stopColor={spec.paint} />
            <stop offset=".5" stopColor={spec.paint} />
            <stop offset=".94" stopColor={spec.paint} />
            <stop offset="1" stopColor={spec.rim} />
          </linearGradient>
        </defs>
        {legs.map((i) => (
          <ellipse
            key={i}
            fill="#3a1922"
            style={{ filter: 'blur(3px)' }}
            rx={walk === 'sunrise' ? 42 : 24}
            ry={6}
            cx={foot(walk, 0, i).x}
            cy={(walk === 'sunrise' ? 638 : 660) - (i < 2 ? 9 : 0)}
          />
        ))}
        {legs.map((i) => (
          <path
            key={i}
            data-leg={i}
            d={limb(walk, 0, 0, i)}
            fill={i < 2 ? spec.far : 'url(#' + id + '-edge)'}
          />
        ))}
        <g clipPath={'url(#' + id + '-body)'}>
          <image width="720" height="720" href={wildlifeSrc('wildlife/' + spec.frame + '.png')} />
          {walk === 'sunset' && (
            <image
              data-glance=""
              width="720"
              height="720"
              visibility="hidden"
              href={wildlifeSrc('wildlife/gazelle-sunset-glance.png')}
            />
          )}
        </g>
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
