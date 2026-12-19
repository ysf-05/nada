import { useEffect, useId, useMemo, useRef } from 'react'
import { onScrollProgress } from './scrollProgress'
import { wildlifeSrc } from './assets'
import { foot, gait, limb, trail, type Walk } from './gait'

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

// A broad pad at sunrise, two narrow hoof impressions at dusk. The SVG
// remains fixed to the ground while the adjacent walk layer moves.
function Track({ camel }: { camel: boolean }) {
  return (
    <>
      <path
        fill={camel ? '#633644' : '#341922'}
        fillOpacity=".6"
        d={
          camel
            ? 'M-16 0Q-13 -11 20 -9Q45 -8 35 -1L28 0Q47 2 33 7Q-5 14 -16 0'
            : 'M-10 -3Q-8 -11 20 -5Q16 -1 -10 -3M-9 2Q14 -1 21 3Q-5 13 -9 2'
        }
      />
      <path
        fill={camel ? '#ffd2a2' : '#ffb66a'}
        fillOpacity=".74"
        d={camel ? 'M-16 1Q-6 12 36 6Q-5 19 -16 1' : 'M-9 4Q-4 10 20 4Q-5 15 -9 4'}
      />
      <path
        className="kicked-sand"
        fill={camel ? '#ffe4b9' : '#ffc589'}
        d="M-12 -2l-8 -2 4 -3zM-1 -6l-5 -4 6 1zM-26 1l-5 -3 6 -1z"
      />
    </>
  )
}

export function DesertWalk({ walk, filter, viewing }: { walk: Walk; filter: string; viewing: boolean }) {
  const sand = useRef<SVGSVGElement>(null)
  const cycles = viewing ? gait[walk].cycles : 1
  const tracks = useMemo(() => trail(walk, cycles), [walk, cycles])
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
    const marks = sand.current!.querySelectorAll('g')
    let count = 0
    function pose(cycle: number) {
      while (count < tracks.length && tracks[count].release < cycle) marks[count++].classList.add('pressed')
      while (count && tracks[count - 1].release >= cycle) marks[--count].classList.remove('pressed')

      const bob = (walk === 'sunrise' ? 4 : 2.5) * Math.sin(4 * Math.PI * cycle)
      el.style.transform = `translate3d(${(direction * cycle * stride) / 7.2}%,0,0)`
      body.setAttribute('transform', `translate(0 ${bob})`)
      paths.forEach((leg, i) => {
        leg.setAttribute('d', limb(walk, cycle, bob, i))
        const { x, lift, far } = foot(walk, cycle, i)
        shadows[i].setAttribute('cx', String(x + direction * 5))
        shadows[i].setAttribute('opacity', String((far ? 0.33 : 0.49) * (1 - lift)))
      })
    }
    let task = 0
    if (!viewing) return onScrollProgress(pose)
    const start = performance.now()
    function move(time: number) {
      const elapsed = time - start
      const t = Math.min(1, Math.max(0, (elapsed - 350) / duration))
      // Ease at the ends with a constant speed through the middle.
      const ramp = 0.16
      const progress =
        t < ramp ? (t * t) / (2 * ramp) : t > 1 - ramp ? 1 - ramp - (1 - t) ** 2 / (2 * ramp) : t - ramp / 2
      pose((cycles * progress) / (1 - ramp))
      if (t < 1) task = requestAnimationFrame(move)
    }
    // The gazelle stops and looks towards the passing flock.
    const up = glance && window.setTimeout(() => turn(true), duration + 400)
    const down = glance && window.setTimeout(() => turn(false), duration + 2180)
    task = requestAnimationFrame(move)
    return () => {
      cancelAnimationFrame(task)
      if (up) clearTimeout(up)
      if (down) clearTimeout(down)
    }
  }, [walk, duration, direction, stride, cycles, tracks, viewing])
  return (
    <>
      <svg className="sand-trail" viewBox="0 0 720 720" ref={sand}>
        {tracks.map(({ x, y, leg }, i) => (
          <g
            key={i}
            style={{ '--imprint': 0.84 + 0.16 * Math.sin(i * 7.3) } as React.CSSProperties}
            transform={`translate(${x} ${y}) scale(${direction} ${leg < 2 ? 0.82 : 1})`}
          >
            <Track camel={walk === 'sunrise'} />
          </g>
        ))}
      </svg>
      <div className={'desert-walk ' + (walk === 'sunrise' ? 'dawn-walk' : 'dusk-walk')} ref={root}>
        <svg viewBox="0 0 720 720" style={{ filter }}>
          <path
            fill={spec.far}
            opacity=".23"
            filter="blur(8px)"
            d={
              walk === 'sunrise'
                ? 'M180 638Q356 617 523 625L858 643Q655 667 495 647Z'
                : 'M70 670Q144 633 480 654L220 673 30 705Z'
            }
          />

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
    </>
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
