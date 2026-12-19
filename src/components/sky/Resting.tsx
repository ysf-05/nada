import { useEffect, useId, useRef } from 'react'
import { camelNeck, headPose } from './poses'
import { onScrollProgress } from './scrollProgress'

export function Gazelle({ src, viewing }: { src: string; viewing: boolean }) {
  const id = useId().replace(/:/g, '')
  const neck = useRef<SVGGElement>(null)
  useEffect(() => {
    const el = neck.current!
    const pose = (t: number) =>
      el.setAttribute('transform', `rotate(${-13 * headPose('sunset', t, viewing)} 474 311)`)
    if (!viewing) return onScrollProgress(pose)
    // The flock reaches the gazelle after its last footfall.
    return play(6500, pose)
  }, [viewing])
  return (
    <>
      <defs>
        <clipPath id={id + '-torso'}>
          <path d="M0 0H398V281L457 288L473 306 538 310V720H0Z" />
        </clipPath>
        <clipPath id={id + '-neck'}>
          <path d="M405 0H720V295L545 295Q524 345 491 351L445 319 445 279 405 269Z" />
        </clipPath>
      </defs>
      <image width="720" height="720" href={src} clipPath={`url(#${id}-torso)`} />
      <g ref={neck} data-glance="">
        <image width="720" height="720" href={src} clipPath={`url(#${id}-neck)`} />
      </g>
    </>
  )
}

// A single finite pass, with no React renders or layout reads during motion.
function play(duration: number, draw: (t: number) => void) {
  const start = performance.now()
  let request = 0
  function run(time: number) {
    const t = Math.min(1, Math.max(0, time - start) / duration)
    draw(t)
    if (t < 1) request = requestAnimationFrame(run)
  }
  request = requestAnimationFrame(run)
  return () => cancelAnimationFrame(request)
}

export function Resting({
  phase,
  src,
  filter,
  viewing,
  still,
}: {
  phase: 'day' | 'night' | 'sunset'
  src: string
  filter: string
  viewing: boolean
  still?: number
}) {
  const id = useId().replace(/:/g, '')
  const neck = useRef<SVGPathElement>(null)
  const rim = useRef<SVGPathElement>(null)
  const day = phase === 'day'
  const initial = camelNeck(day, still ?? 0)
  useEffect(() => {
    if (phase === 'sunset' || still !== undefined) return
    const contour = neck.current!,
      light = rim.current!
    const draw = (t: number) => {
      const { outline, back } = camelNeck(day, headPose(phase, t, viewing))
      contour.setAttribute('d', outline)
      light.setAttribute('d', back)
    }
    if (day && !viewing) return onScrollProgress(draw)
    return play(day ? 5400 : 4900, draw)
  }, [phase, day, viewing, still])

  return (
    <svg className="relative block w-full overflow-visible" viewBox="0 0 720 720" style={{ filter }}>
      {phase === 'sunset' ? (
        <Gazelle src={src} viewing={false} />
      ) : (
        <>
          <defs>
            <clipPath id={id}>
              <path
                d={
                  day
                    ? 'M319 0H720V720H0V505H220L282 347 295 316 298 194Z'
                    : 'M0 0H384L386 298 409 370 433 438 460 456 539 467 533 720H0Z'
                }
              />
            </clipPath>
            <linearGradient id={id + '-fur'} x2="0" y2="1">
              <stop stopColor={day ? '#604732' : '#19283e'} />
              <stop offset="1" stopColor={day ? '#583e29' : '#131f33'} />
            </linearGradient>
          </defs>
          <image width="720" height="720" href={src} clipPath={`url(#${id})`} />
          <path data-neck="" ref={neck} fill={`url(#${id}-fur)`} d={initial.outline} />
          <path
            ref={rim}
            fill="none"
            stroke={day ? '#ac8455' : '#7389a1'}
            strokeOpacity=".66"
            strokeWidth={day ? 2.6 : 3.5}
            strokeLinejoin="round"
            d={initial.back}
          />
        </>
      )}
    </svg>
  )
}
