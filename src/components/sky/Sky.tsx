import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useLocation } from 'wouter'
import { AnimatePresence, motion, useIsPresent, useMotionValue, useSpring, useTransform } from 'framer-motion'
import { localParts } from '@/model'
import { CelestialBody } from './CelestialBody'
import { SCENE_SIZES, sceneSrc, sceneSrcSet, warmPhase, wildlifeSrc } from './assets'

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
  } catch { /* ignore */ }
  return null
}

interface SkyValue { phase: Phase; livePhase: Phase; override: Phase | null; setOverride: (p: Phase | null) => void }
const SkyCtx = createContext<SkyValue | null>(null)

export function SkyProvider({ children }: { children: ReactNode }) {
  const [override, setOverride] = useState<Phase | null>(initialOverride)
  const [livePhase, setLive] = useState<Phase>(() => { const p = localParts(new Date()); return phaseForHour(p.h, p.mi) })
  useEffect(() => {
    const id = setInterval(() => { const p = localParts(new Date()); setLive(phaseForHour(p.h, p.mi)) }, 60000)
    return () => clearInterval(id)
  }, [])
  const value = useMemo(() => ({ phase: override ?? livePhase, livePhase, override, setOverride }), [override, livePhase])
  return <SkyCtx.Provider value={value}>{children}</SkyCtx.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useSky() {
  const v = useContext(SkyCtx)
  if (!v) throw new Error('useSky outside SkyProvider')
  return v
}

const VEIL: Record<Phase, string> = {
  sunset: 'linear-gradient(180deg, hsl(250 45% 10% / .6) 0%, hsl(250 40% 12% / .32) 42%, hsl(18 48% 11% / .3) 72%, hsl(235 45% 7% / .64) 100%)',
  night: 'linear-gradient(180deg, hsl(232 55% 6% / .38) 0%, hsl(232 45% 9% / .18) 42%, hsl(220 45% 8% / .36) 72%, hsl(232 50% 5% / .68) 100%)',
  sunrise: 'linear-gradient(180deg, hsl(236 44% 12% / .68) 0%, hsl(265 30% 14% / .44) 42%, hsl(24 42% 13% / .38) 72%, hsl(235 40% 8% / .66) 100%)',
  day: 'linear-gradient(180deg, hsl(218 46% 11% / .74) 0%, hsl(216 40% 14% / .54) 44%, hsl(26 40% 12% / .44) 74%, hsl(232 42% 8% / .68) 100%)',
}

type AnimMode = 'glanceOnce' | 'stride' | 'sequence'

interface WildlifeSpec {
  frames: string[]
  alt: string
  posClass: string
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
    alt: 'Arabian sand gazelle walking across Al Dhafra dunes at sunset',
    posClass: 'left-[8%] md:left-[11%] bottom-[17%] md:bottom-[19%] w-[155px] sm:w-[190px] md:w-[230px]',
    filter: 'brightness(0.84) contrast(0.95) saturate(0.88) sepia(0.14)',
    maxOpacity: 0.9,
    shadowColor: 'hsl(245 45% 8% / 0.56)',
    walks: true,
    mode: 'glanceOnce',
    walkDelta: [130, -34],
  },
  night: {
    frames: ['wildlife/camel-night-awake.png', 'wildlife/camel-night.png', 'wildlife/camel-night-asleep.png'],
    alt: 'Arabian camel settling down to sleep beside the ghaf tree on moonlit Al Dhafra dunes',
    posClass: 'left-[31%] md:left-[33%] bottom-[16%] md:bottom-[18%] w-[145px] sm:w-[175px] md:w-[215px]',
    filter: 'brightness(0.76) contrast(0.95) saturate(0.82)',
    maxOpacity: 0.88,
    shadowColor: 'hsl(232 60% 4% / 0.65)',
    walks: false,
    mode: 'sequence',
  },
  sunrise: {
    frames: ['wildlife/camel-sunrise.png', 'wildlife/camel-sunrise-2.png'],
    alt: 'Arabian camel striding along Al Dhafra dunes at sunrise',
    posClass: 'right-[9%] md:right-[12%] bottom-[17%] md:bottom-[19%] w-[165px] sm:w-[205px] md:w-[250px]',
    filter: 'brightness(0.87) contrast(0.95) saturate(0.9) sepia(0.08)',
    maxOpacity: 0.9,
    shadowColor: 'hsl(25 38% 10% / 0.52)',
    walks: true,
    mode: 'stride',
    walkDelta: [-125, 22],
  },
  day: {
    frames: ['wildlife/camel-day-up.png', 'wildlife/camel-day-mid.png', 'wildlife/camel-day.png'],
    alt: 'Arabian camel lowering its head to drink calmly on the sunlit Al Dhafra desert floor',
    posClass: 'right-[6%] md:right-[9%] bottom-[16%] md:bottom-[18%] w-[165px] sm:w-[205px] md:w-[245px]',
    filter: 'brightness(0.86) contrast(0.95) saturate(0.88) sepia(0.1)',
    maxOpacity: 0.9,
    shadowColor: 'hsl(28 40% 10% / 0.52)',
    walks: false,
    mode: 'sequence',
    pool: true,
  },
}

const rand = (i: number) => { const x = Math.sin(i * 9301 + 49297) * 233280; return x - Math.floor(x) }
const STARS = Array.from({ length: 90 }, (_, i) => ({ x: rand(i) * 100, y: rand(i + 300) * 58, s: 1 + rand(i + 700) * 1.8, d: 2.5 + rand(i + 900) * 4, delay: rand(i + 1100) * 5 }))
const MOTES = Array.from({ length: 22 }, (_, i) => ({ x: rand(i + 40) * 100, y: 62 + rand(i + 80) * 36, s: 3 + rand(i + 120) * 6, d: 10 + rand(i + 160) * 14, delay: -rand(i + 200) * 20, dx: (rand(i + 240) - 0.5) * 120 }))

// Fixed maximum animation speeds (progress units per second) so fast scrolling or scroll borders NEVER rush any animal
const WALK_MAX_SPEED = 0.30
const POSE_MAX_SPEED = 0.55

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

/**
 * Self-contained wildlife instance per sky phase.
 * Owns its own animProgress and stepFrame so when a sky phase changes (e.g. Next/Back on Coach),
 * the exiting animal freezes on its exact current frame & position while smoothly fading out with the sky.
 */
function WildlifeActor({ phase, loc, isAutoAnimPage }: { phase: Phase; loc: string; isAutoAnimPage: boolean }) {
  const isPresent = useIsPresent()
  const w = WILDLIFE[phase]

  const initialRatio = isAutoAnimPage ? 0 : getScrollRatio()
  const animProgress = useMotionValue(initialRatio)
  const targetRef = useRef(isAutoAnimPage ? 1 : initialRatio)
  const currentRef = useRef(initialRatio)

  const [stepFrame, setStepFrame] = useState(() => frameForProgress(w, initialRatio))
  const [bobOffset, setBobOffset] = useState(0)

  const dx = w.walkDelta?.[0] ?? 0
  const dy = w.walkDelta?.[1] ?? 0
  const walkX = useTransform(animProgress, [0, 1], [0, dx])
  const walkY = useTransform(animProgress, [0, 1], [0, dy])

  // Velocity-clamped animation loop; freezes immediately when isPresent === false (during exit fade-out)
  useEffect(() => {
    if (!isPresent) return
    let rafId = 0
    let lastTime = performance.now()

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000))
      lastTime = now

      const cur = currentRef.current
      const tgt = targetRef.current
      const diff = tgt - cur

      if (Math.abs(diff) > 0.0005) {
        const maxSpeed = w.walks ? WALK_MAX_SPEED : POSE_MAX_SPEED
        const desiredVel = diff * (w.walks ? 3.8 : 5.2)
        const clampedVel = Math.max(-maxSpeed, Math.min(maxSpeed, desiredVel))
        let next = cur + clampedVel * dt
        if ((diff > 0 && next > tgt) || (diff < 0 && next < tgt)) next = tgt
        next = Math.max(0, Math.min(1, next))

        currentRef.current = next
        animProgress.set(next)

        const nextFrame = frameForProgress(w, next)
        setStepFrame((prev) => (prev === nextFrame ? prev : nextFrame))

        if (w.walks) {
          const bob =
            w.mode === 'glanceOnce'
              ? Math.abs(Math.sin(next * Math.PI * 10)) > 0.65 ? -2 : 0
              : nextFrame === 1 ? -2 : 0
          setBobOffset((prev) => (prev === bob ? prev : bob))
        } else {
          setBobOffset((prev) => (prev === 0 ? prev : 0))
        }
      } else if (cur !== tgt) {
        currentRef.current = tgt
        animProgress.set(tgt)
        setBobOffset(0)
        const finalFrame = frameForProgress(w, tgt)
        setStepFrame((prev) => (prev === finalFrame ? prev : finalFrame))
      }

      rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [isPresent, w, animProgress])

  // Bind scroll/wheel listeners only while present; immediately detach on exit so outgoing animal stays frozen
  useEffect(() => {
    if (!isPresent) return

    if (!isAutoAnimPage) {
      const syncScroll = () => {
        targetRef.current = getScrollRatio()
      }
      const r = getScrollRatio()
      currentRef.current = r
      targetRef.current = r
      animProgress.set(r)
      setStepFrame(frameForProgress(w, r))
      setBobOffset(0)

      window.addEventListener('scroll', syncScroll, { passive: true })
      window.addEventListener('resize', syncScroll, { passive: true })
      const ro = new ResizeObserver(syncScroll)
      ro.observe(document.documentElement)
      return () => {
        window.removeEventListener('scroll', syncScroll)
        window.removeEventListener('resize', syncScroll)
        ro.disconnect()
      }
    }

    // Short pages (/coach, /kit): start at 0, automatically animate to 1 at capped speed, and rest at 1.
    // Scrolling up reverses smoothly with adaptive short-page sensitivity.
    currentRef.current = 0
    animProgress.set(0)
    targetRef.current = 1
    setStepFrame(0)
    setBobOffset(0)

    let lastScrollY = window.scrollY
    let lastTouchY: number | null = null

    const applyDelta = (deltaY: number) => {
      if (Math.abs(deltaY) < 0.5) return
      const curTarget = targetRef.current
      const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight)
      const denom = Math.max(110, Math.min(240, maxScroll > 40 ? maxScroll * 0.7 : 160))
      if (deltaY < 0) {
        targetRef.current = Math.max(0, curTarget + deltaY / denom)
      } else {
        if (curTarget >= 1) return
        targetRef.current = Math.min(1, curTarget + deltaY / denom)
      }
    }

    const onScroll = () => {
      const dyScroll = window.scrollY - lastScrollY
      lastScrollY = window.scrollY
      applyDelta(dyScroll)
    }

    const onWheel = (e: WheelEvent) => {
      const atTop = window.scrollY <= 1
      const atBottom = window.scrollY >= Math.max(0, document.documentElement.scrollHeight - window.innerHeight - 1)
      if ((e.deltaY < 0 && atTop) || (e.deltaY > 0 && atBottom)) {
        applyDelta(e.deltaY)
      }
    }

    const onTouchStart = (e: TouchEvent) => {
      lastTouchY = e.touches[0]?.clientY ?? null
    }
    const onTouchMove = (e: TouchEvent) => {
      const y = e.touches[0]?.clientY
      if (y == null || lastTouchY == null) return
      const dyTouch = lastTouchY - y
      lastTouchY = y
      const atTop = window.scrollY <= 1
      const atBottom = window.scrollY >= Math.max(0, document.documentElement.scrollHeight - window.innerHeight - 1)
      if ((dyTouch < 0 && atTop) || (dyTouch > 0 && atBottom)) {
        applyDelta(dyTouch * 1.3)
      }
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('wheel', onWheel, { passive: true })
    window.addEventListener('touchstart', onTouchStart, { passive: true })
    window.addEventListener('touchmove', onTouchMove, { passive: true })

    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('wheel', onWheel)
      window.removeEventListener('touchstart', onTouchStart)
      window.removeEventListener('touchmove', onTouchMove)
    }
  }, [isPresent, isAutoAnimPage, loc, w, animProgress])

  return (
    <motion.div
      className={`pointer-events-none absolute ${w.posClass}`}
      style={w.walks ? { x: walkX, y: walkY } : undefined}
      initial={{ opacity: 0 }}
      animate={{ opacity: w.maxOpacity }}
      exit={{ opacity: 0 }}
      transition={{ duration: 1.5, ease: [0.4, 0, 0.2, 1] }}
    >
      {/* Soft feathered desert ground contact shadow */}
      <div
        className="absolute inset-x-[12%] bottom-[2%] h-[18%] rounded-full blur-md"
        style={{ background: `radial-gradient(ellipse at center, ${w.shadowColor} 0%, transparent 72%)` }}
      />
      {/* Subtle desert water shimmer beneath the drinking camel during day */}
      {w.pool && (
        <div
          className="absolute left-[4%] bottom-[3%] h-[10%] w-[48%] rounded-full blur-[2px]"
          style={{ background: 'radial-gradient(ellipse at center, hsl(192 65% 78% / 0.42) 0%, hsl(195 55% 65% / 0.14) 55%, transparent 78%)' }}
        />
      )}

      {/* Preloaded frame stack */}
      <div
        className="relative"
        style={{
          transform: w.walks ? `translateY(${bobOffset}px)` : 'translateY(0px)',
          transition: 'transform 160ms ease-out',
        }}
      >
        {w.frames.map((src, idx) => {
          const active = idx === Math.min(stepFrame, w.frames.length - 1)
          return (
            <img
              key={src}
              src={wildlifeSrc(src)}
              decoding="async"
              alt={idx === 0 ? w.alt : ''}
              className={`${idx === 0 ? 'relative' : 'absolute inset-0'} h-auto w-full select-none object-contain`}
              style={{
                opacity: active ? 1 : 0,
                transition: w.mode === 'stride' ? undefined : 'opacity 320ms ease-in-out',
                filter: w.filter,
                maskImage: 'linear-gradient(to top, transparent 0%, rgba(0,0,0,0.88) 7%, black 18%)',
                WebkitMaskImage: 'linear-gradient(to top, transparent 0%, rgba(0,0,0,0.88) 7%, black 18%)',
              }}
            />
          )
        })}
      </div>
    </motion.div>
  )
}

export function SkyBackdrop() {
  const { phase: wanted } = useSky()
  // Show a new phase only once its painting and animal frames are decoded, so the crossfade
  // never starts on a half-loaded image. Cached phases switch on the same frame.
  const [phase, setPhase] = useState<Phase>(wanted)
  useEffect(() => {
    if (wanted === phase) return
    let live = true
    const go = () => { if (live) setPhase(wanted) }
    const t = setTimeout(go, 2500)
    warmPhase(wanted, WILDLIFE[wanted].frames).then(go)
    return () => { live = false; clearTimeout(t) }
  }, [wanted, phase])

  // After the first paint, fetch the other three phases in the background.
  useEffect(() => {
    const later = (fn: () => void) => ('requestIdleCallback' in window ? window.requestIdleCallback(fn, { timeout: 3000 }) : setTimeout(fn, 1200))
    later(() => {
      warmPhase(phase, WILDLIFE[phase].frames).then(() => {
        PHASES.filter((p) => p !== phase).reduce((chain, p) => chain.then(() => warmPhase(p, WILDLIFE[p].frames)), Promise.resolve())
      })
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const [loc] = useLocation()
  const isAutoAnimPage = loc === '/coach' || loc === '/kit'

  const mx = useMotionValue(0), my = useMotionValue(0)
  const sx = useSpring(mx, { stiffness: 30, damping: 20 }), sy = useSpring(my, { stiffness: 30, damping: 20 })
  const tx = useTransform(sx, (v) => v * -12)
  const ox = useTransform(sx, (v) => v * 22), oy = useTransform(sy, (v) => v * 12)

  // Unified page scroll ratio for the desert backdrop pan
  const pageScrollRatio = useMotionValue(0)
  const smoothBackdropScroll = useSpring(pageScrollRatio, { stiffness: 45, damping: 24 })
  const sceneScrollY = useTransform(smoothBackdropScroll, [0, 1], [0, -28])
  const ty = useTransform([sy, sceneScrollY], ([p, s]: number[]) => p * -7 + s)

  useEffect(() => {
    const sync = () => pageScrollRatio.set(getScrollRatio())
    sync()
    window.addEventListener('scroll', sync, { passive: true })
    window.addEventListener('resize', sync, { passive: true })
    return () => {
      window.removeEventListener('scroll', sync)
      window.removeEventListener('resize', sync)
    }
  }, [loc, pageScrollRatio])

  useEffect(() => {
    const on = (e: PointerEvent) => { mx.set(e.clientX / window.innerWidth - 0.5); my.set(e.clientY / window.innerHeight - 0.5) }
    window.addEventListener('pointermove', on)
    return () => window.removeEventListener('pointermove', on)
  }, [mx, my])

  const starry = phase === 'night' || phase === 'sunset'

  return (
    <div className="fixed inset-0 z-0 overflow-hidden bg-[hsl(232_45%_7%)]" aria-hidden>
      {/* Unified desert painting + grounded wildlife container */}
      <motion.div className="absolute -inset-x-[4%] -top-[2%] -bottom-[10%]" style={{ x: tx, y: ty }}>
        <AnimatePresence initial={false}>
          <motion.img
            key={phase}
            src={sceneSrc(phase)}
            srcSet={sceneSrcSet(phase)}
            sizes={SCENE_SIZES}
            fetchPriority="high"
            decoding="async"
            alt=""
            className="absolute inset-0 h-full w-full object-cover object-bottom"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.5, ease: [0.4, 0, 0.2, 1] }}
          />
        </AnimatePresence>

        {/* Independent per-phase wildlife instances: exiting animal freezes on its exact frame & fades out cleanly with the sky */}
        <AnimatePresence initial={false}>
          <WildlifeActor key={phase} phase={phase} loc={loc} isAutoAnimPage={isAutoAnimPage} />
        </AnimatePresence>
      </motion.div>

      <motion.div className="absolute inset-0" animate={{ opacity: starry ? (phase === 'night' ? 1 : 0.35) : 0 }} transition={{ duration: 1.8 }}>
        {STARS.map((s, i) => (
          <span key={i} className="star" style={{ left: `${s.x}%`, top: `${s.y}%`, width: s.s, height: s.s, ['--d' as string]: `${s.d}s`, ['--delay' as string]: `${s.delay}s` }} />
        ))}
      </motion.div>
      <motion.div className="absolute inset-0" animate={{ opacity: phase === 'day' ? 0.15 : phase === 'sunset' ? 0.5 : 0.9 }} transition={{ duration: 1.8 }}>
        {MOTES.map((m, i) => (
          <span key={i} className="mote" style={{ left: `${m.x}%`, top: `${m.y}%`, width: m.s, height: m.s, ['--d' as string]: `${m.d}s`, ['--delay' as string]: `${m.delay}s`, ['--dx' as string]: `${m.dx}px` }} />
        ))}
      </motion.div>
      <AnimatePresence initial={false}>
        <motion.div key={phase} className="absolute inset-0" style={{ background: VEIL[phase] }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 1.6 }} />
      </AnimatePresence>
      <CelestialBody phase={phase} ox={ox} oy={oy} />
    </div>
  )
}
