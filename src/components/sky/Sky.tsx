import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'

import { AnimatePresence, motion, useIsPresent, useMotionValue, useReducedMotion } from 'framer-motion'
import { localParts } from '@/model/time'
import { DawnWalk, DuskFlock } from './DesertMotion'
import { CelestialBody } from './CelestialBody'
import { sceneSrc, warmPhase, wildlifeSrc } from './assets'

export type Phase = 'sunset' | 'night' | 'sunrise' | 'day'
export const PHASES: Phase[] = ['sunset', 'night', 'sunrise', 'day']

export function phaseForHour(h: number, m = 0): Phase {
  const x = h + m / 60
  if (x >= 16.75 && x < 19) return 'sunset'
  if (x >= 19 || x < 5) return 'night'
  if (x >= 5 && x < 7.5) return 'sunrise'
  return 'day'
}

function initialOverride(): Phase | null {
  try {
    const q = new URLSearchParams(window.location.search).get('sky')
    if (!q) return null
    if ((PHASES as string[]).includes(q)) return q as Phase
    const m = /^(\d{1,2}):?(\d{2})?$/.exec(q)
    if (m) return phaseForHour(Number(m[1]) % 24, Number(m[2] ?? 0))
  } catch {
    /* ignore */
  }
  return null
}

interface SkyValue {
  requested: Phase
  phase: Phase
  livePhase: Phase
  override: Phase | null
  setOverride: (p: Phase | null) => void
}
const SkyCtx = createContext<SkyValue | null>(null)

export function SkyProvider({ children }: { children: ReactNode }) {
  const [override, setOverride] = useState<Phase | null>(initialOverride)
  const [livePhase, setLive] = useState<Phase>(() => {
    const p = localParts(new Date())
    return phaseForHour(p.h, p.mi)
  })
  useEffect(() => {
    const id = setInterval(() => {
      const p = localParts(new Date())
      setLive(phaseForHour(p.h, p.mi))
    }, 60000)
    return () => clearInterval(id)
  }, [])
  // Keep the controls responsive while loading. Commit the palette, painting
  // and actor together, even when the connection is slow or the user skips skies.
  const requested = override ?? livePhase
  const [phase, setPhase] = useState(requested)
  useEffect(() => {
    if (requested === phase) return
    let active = true
    const show = () => {
      if (active) setPhase(requested)
    }
    const timer = setTimeout(show, 3500)
    warmPhase(requested, WILDLIFE[requested].frames).then(show)
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [requested, phase])
  const value = useMemo(
    () => ({ phase, requested, livePhase, override, setOverride }),
    [phase, requested, livePhase, override],
  )
  return <SkyCtx.Provider value={value}>{children}</SkyCtx.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useSky() {
  const v = useContext(SkyCtx)
  if (!v) throw new Error('useSky outside SkyProvider')
  return v
}

const VEIL: Record<Phase, string> = {
  sunset:
    'linear-gradient(180deg, hsl(304 39% 11% / .6) 0%, hsl(250 40% 12% / .32) 42%, hsl(18 48% 11% / .3) 72%, hsl(328 45% 9% / .64) 100%)',
  night:
    'linear-gradient(180deg, hsl(232 55% 6% / .38) 0%, hsl(232 45% 9% / .18) 42%, hsl(220 45% 8% / .36) 72%, hsl(232 50% 5% / .68) 100%)',
  sunrise:
    'linear-gradient(180deg, hsl(236 44% 12% / .68) 0%, hsl(265 30% 14% / .44) 42%, hsl(24 42% 13% / .38) 72%, hsl(235 40% 8% / .66) 100%)',
  day: 'linear-gradient(180deg, hsl(202 24% 12% / .69) 0%, hsl(31 37% 14% / .54) 44%, hsl(28 52% 12% / .38) 74%, hsl(23 42% 8% / .64) 100%)',
}

type AnimMode = 'glanceOnce' | 'stride' | 'sequence'

interface WildlifeSpec {
  frames: string[]
  alt: string

  filter: string
  maxOpacity: number
  shadowColor: string
  walks: boolean
  mode: AnimMode
  walkDelta?: [number, number]
  pool?: boolean
}

const WILDLIFE: Record<Phase, WildlifeSpec> = {
  sunset: {
    frames: ['wildlife/gazelle-sunset.png', 'wildlife/gazelle-sunset-glance.png'],
    alt: 'Arabian sand gazelle looking up at sunset',

    filter: 'brightness(0.84) contrast(0.95) saturate(0.88) sepia(0.14)',
    maxOpacity: 0.9,
    shadowColor: 'hsl(245 45% 8% / 0.56)',
    walks: false,
    mode: 'glanceOnce',
  },
  night: {
    frames: ['wildlife/camel-night-awake.png', 'wildlife/camel-night.png', 'wildlife/camel-night-asleep.png'],
    alt: 'Arabian camel settling down to sleep beside the ghaf tree on moonlit Al Dhafra dunes',

    filter: 'brightness(0.76) contrast(0.95) saturate(0.82)',
    maxOpacity: 0.88,
    shadowColor: 'hsl(232 60% 4% / 0.65)',
    walks: false,
    mode: 'sequence',
  },
  sunrise: {
    frames: ['wildlife/camel-sunrise.png', 'wildlife/camel-sunrise-2.png'],
    alt: 'Arabian camel striding along Al Dhafra dunes at sunrise',

    filter: 'brightness(0.87) contrast(0.95) saturate(0.9) sepia(0.08)',
    maxOpacity: 0.9,
    shadowColor: 'hsl(25 38% 10% / 0.52)',
    walks: true,
    mode: 'stride',
    walkDelta: [-26, 4],
  },
  day: {
    frames: ['wildlife/camel-day-up.png', 'wildlife/camel-day-mid.png', 'wildlife/camel-day.png'],
    alt: 'Arabian camel lowering its head to drink calmly on the sunlit Al Dhafra desert floor',

    filter: 'brightness(0.86) contrast(0.95) saturate(0.88) sepia(0.1)',
    maxOpacity: 0.9,
    shadowColor: 'hsl(28 40% 10% / 0.52)',
    walks: false,
    mode: 'sequence',
    pool: true,
  },
}

const rand = (i: number) => {
  const x = Math.sin(i * 9301 + 49297) * 233280
  return x - Math.floor(x)
}
const STARS = Array.from({ length: 33 }, (_, i) => ({
  x: rand(i) * 100,
  y: rand(i + 300) * 58,
  s: 1 + rand(i + 700) * 1.8,
  d: 2.5 + rand(i + 900) * 4,
  delay: rand(i + 1100) * 5,
}))
const MOTES = Array.from({ length: 8 }, (_, i) => ({
  x: rand(i + 40) * 100,
  y: 62 + rand(i + 80) * 36,
  s: 3 + rand(i + 120) * 6,
  d: 10 + rand(i + 160) * 14,
  delay: -rand(i + 200) * 20,
  dx: (rand(i + 240) - 0.5) * 120,
}))

function getScrollRatio() {
  const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight)
  if (maxScroll <= 1) return 0
  return Math.max(0, Math.min(1, window.scrollY / maxScroll))
}

function frameForProgress(spec: WildlifeSpec, v: number): number {
  if (spec.mode === 'glanceOnce') {
    return v >= 0.38 && v <= 0.62 ? 1 : 0
  }
  if (spec.mode === 'stride') {
    if (v <= 0.015 || v >= 0.985) return 0
    return Math.floor(v * 8) % 2 === 0 ? 0 : 1
  }
  if (v < 0.34) return 0
  if (v < 0.68) return 1
  return Math.min(2, spec.frames.length - 1)
}

// Wake only for an actual change. No per-frame React updates or layout reads.
function WildlifeActor({ phase, viewing, replay }: { phase: Phase; viewing: boolean; replay: number }) {
  const w = WILDLIFE[phase]
  const visible = useIsPresent()
  const reduced = useReducedMotion()
  const walking = viewing && !reduced && phase === 'sunrise'
  const actor = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = actor.current
    if (!visible || !el || walking) return
    const frames = el.querySelectorAll('img')
    let current = viewing || reduced ? 0 : getScrollRatio(),
      target = current,
      frame = -1,
      request = 0,
      last = 0
    const [dx, dy] = w.walkDelta ?? [0, 0]

    function draw() {
      // In the landscape the camel pauses for a drink and raises its head again.
      const pose = viewing && w.pool ? Math.min(1, current * 2.65, (1 - current) * 3.4) : current
      const next = reduced ? (viewing ? replay % frames.length : 0) : frameForProgress(w, pose)
      if (next !== frame) {
        frames.forEach((image, i) => {
          image.style.opacity = i === next ? '1' : '0'
        })
        frame = next
      }
      if (w.walks) {
        const bob = Math.sin(current * Math.PI * 16) * 1.15
        el!.style.transform = 'translate3d(' + dx * current + 'px,' + (dy * current + bob) + 'px,0)'
      }
    }
    function advance(time: number) {
      request = 0
      const dt = Math.max(1, Math.min(40, time - last))
      last = time
      const delta = target - current
      const limit = dt * (w.walks ? 0.00085 : 0.00135)
      current += Math.sign(delta) * Math.min(limit, Math.abs(delta) * (1 - Math.exp(-dt / 85)))
      if (Math.abs(target - current) < 0.001) current = target
      draw()
      if (current !== target) request = requestAnimationFrame(advance)
    }
    function sync() {
      target = getScrollRatio()
      if (!request && target !== current) {
        last = performance.now()
        request = requestAnimationFrame(advance)
      }
    }
    draw()
    if (reduced) return
    if (viewing) {
      // A finite pass plays on entry, on a change of sky, or on a deliberate tap.
      const start = performance.now()
      const duration = phase === 'sunset' ? 6200 : phase === 'day' ? 5400 : 4200
      function run(time: number) {
        current = Math.min(1, Math.max(0, time - start) / duration)
        draw()
        if (current < 1) request = requestAnimationFrame(run)
      }
      request = requestAnimationFrame(run)
      return () => cancelAnimationFrame(request)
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
  }, [visible, reduced, w, viewing, replay, walking, phase])
  return (
    <motion.div
      className="wildlife pointer-events-none absolute"
      data-animal={phase}
      ref={actor}
      initial={{ opacity: 0 }}
      animate={{ opacity: w.maxOpacity }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduced ? 0 : 0.65 }}
    >
      {walking ? (
        <DawnWalk key={replay} filter={w.filter} />
      ) : (
        <>
          {/* Soft feathered desert ground contact shadow */}
          <div
            className="absolute inset-x-[12%] bottom-[2%] h-[18%] rounded-full blur-md"
            style={{ background: `radial-gradient(ellipse at center, ${w.shadowColor} 0%, transparent 72%)` }}
          />
          {/* Subtle desert water shimmer beneath the drinking camel during day */}
          {w.pool && (
            <div
              className="absolute left-[4%] bottom-[3%] h-[10%] w-[48%] rounded-full blur-[2px]"
              style={{
                background:
                  'radial-gradient(ellipse at center, hsl(192 65% 78% / 0.42) 0%, hsl(195 55% 65% / 0.14) 55%, transparent 78%)',
              }}
            />
          )}

          {/* Preloaded frame stack */}
          <div className="relative">
            {w.frames.map((src, idx) => {
              const active = idx === 0
              return (
                <img
                  key={src}
                  src={wildlifeSrc(src)}
                  decoding="async"
                  alt={idx === 0 ? w.alt : ''}
                  className={`${idx === 0 ? 'relative' : 'absolute inset-0'} h-auto w-full select-none object-contain`}
                  style={{
                    opacity: active ? 1 : 0,
                    transition: w.mode === 'stride' ? 'opacity 60ms' : 'opacity 135ms ease-out',
                    filter: w.filter,
                    maskImage: 'linear-gradient(to top, transparent 0%, rgba(0,0,0,0.88) 7%, black 18%)',
                    WebkitMaskImage: 'linear-gradient(to top, transparent 0%, rgba(0,0,0,0.88) 7%, black 18%)',
                  }}
                />
              )
            })}
          </div>
          {viewing && !reduced && w.pool && (
            <div key={replay} className="pool-rings">
              <i />
              <i />
              <i />
            </div>
          )}
        </>
      )}
    </motion.div>
  )
}

export function SkyBackdrop({ viewing, replay }: { viewing: boolean; replay: number }) {
  const { phase } = useSky()
  const reduced = useReducedMotion()
  const ox = useMotionValue(0),
    oy = useMotionValue(0)
  const starry = phase === 'night' || phase === 'sunset'
  const transition = { duration: reduced ? 0 : 0.65, ease: 'easeOut' as const }
  return (
    <div data-sky-backdrop className="fixed inset-0 z-0 overflow-hidden bg-[hsl(232_45%_7%)]" aria-hidden>
      {/* Unified desert painting + grounded wildlife container */}
      <div className="absolute -inset-x-[4%] -top-[2%] -bottom-[10%]">
        <AnimatePresence initial={false}>
          {/* Keep the outgoing painting opaque until the next is fully visible. */}
          <motion.div
            key={phase}
            className="absolute inset-0"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0, delay: transition.duration } }}
            transition={transition}
          >
            <img
              src={sceneSrc(phase)}
              fetchPriority="high"
              decoding="async"
              alt=""
              className="absolute inset-0 h-full w-full object-cover object-bottom"
            />
            <div className="absolute inset-0 sky-veil" style={{ background: VEIL[phase] }} />
          </motion.div>
        </AnimatePresence>

        {/* Independent per-phase wildlife instances: exiting animal freezes on its exact frame & fades out cleanly with the sky */}
        <AnimatePresence initial={false}>
          <WildlifeActor
            key={phase + (phase === 'sunrise' && viewing ? '-walk' : '')}
            phase={phase}
            viewing={viewing}
            replay={replay}
          />
        </AnimatePresence>
      </div>

      <motion.div
        className="absolute inset-0"
        animate={{ opacity: starry ? (phase === 'night' ? 1 : 0.35) : 0 }}
        transition={transition}
      >
        {starry &&
          STARS.map((s, i) => (
            <span
              key={i}
              className="star"
              style={{
                left: `${s.x}%`,
                top: `${s.y}%`,
                width: s.s,
                height: s.s,
                ['--d' as string]: `${s.d}s`,
                ['--delay' as string]: `${s.delay}s`,
              }}
            />
          ))}
      </motion.div>
      <motion.div
        className="absolute inset-0"
        animate={{ opacity: phase === 'day' ? 0.15 : phase === 'sunset' ? 0.5 : 0.9 }}
        transition={transition}
      >
        {!reduced &&
          MOTES.map((m, i) => (
            <span
              key={i}
              className="mote"
              style={{
                left: `${m.x}%`,
                top: `${m.y}%`,
                width: m.s,
                height: m.s,
                ['--d' as string]: `${m.d}s`,
                ['--delay' as string]: `${m.delay}s`,
                ['--dx' as string]: `${m.dx}px`,
              }}
            />
          ))}
      </motion.div>
      {viewing && !reduced && phase === 'sunset' && <DuskFlock key={replay} />}
      {viewing && !reduced && phase === 'night' && <div className="meteor" key={replay} />}
      <CelestialBody phase={phase} ox={ox} oy={oy} />
    </div>
  )
}
