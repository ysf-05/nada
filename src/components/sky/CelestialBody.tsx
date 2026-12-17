import { useId } from 'react'
import { AnimatePresence, motion, type MotionValue } from 'framer-motion'
import type { Phase } from './Sky'

type SunPhase = 'sunrise' | 'day' | 'sunset'

interface SunSpec {
  x: number
  y: number
  discSize: number
  haloSize: number
  haloOpacity: number
  raysOpacity: number
  coreColor: string
  midColor: string
  limbColor: string
  coronaColor: string
  haloInner: string
  rayColor: string
  overallOpacity: number
}

// Realistic Northern-Hemisphere desert sky arc (facing South):
// East (left) at Sunrise -> High Midday zenith (center) at Day -> West (right) at Sunset.
const SUN_SPECS: Record<SunPhase, SunSpec> = {
  sunrise: {
    x: 28,
    y: 15,
    discSize: 52,
    haloSize: 225,
    haloOpacity: 0.34,
    raysOpacity: 0.36,
    coreColor: 'hsl(36 100% 97%)',
    midColor: 'hsl(30 98% 88%)',
    limbColor: 'hsl(14 92% 76%)',
    coronaColor: 'hsl(352 84% 76%)',
    haloInner: 'hsl(18 88% 72%)',
    rayColor: 'hsl(28 96% 86%)',
    overallOpacity: 0.86,
  },
  day: {
    x: 58,
    y: 12,
    discSize: 50,
    haloSize: 240,
    haloOpacity: 0.28,
    raysOpacity: 0.38,
    coreColor: 'hsl(48 100% 98%)',
    midColor: 'hsl(46 98% 90%)',
    limbColor: 'hsl(42 96% 76%)',
    coronaColor: 'hsl(40 94% 74%)',
    haloInner: 'hsl(44 94% 76%)',
    rayColor: 'hsl(46 98% 90%)',
    overallOpacity: 0.82,
  },
  sunset: {
    x: 88,
    y: 20,
    discSize: 56,
    haloSize: 245,
    haloOpacity: 0.36,
    raysOpacity: 0.32,
    coreColor: 'hsl(42 100% 95%)',
    midColor: 'hsl(34 98% 82%)',
    limbColor: 'hsl(22 94% 66%)',
    coronaColor: 'hsl(16 90% 60%)',
    haloInner: 'hsl(22 92% 60%)',
    rayColor: 'hsl(32 96% 80%)',
    overallOpacity: 0.88,
  },
}

const MOON_POS = { x: 76, y: 16 }
const COLOR_EASE = '1800ms cubic-bezier(0.4, 0, 0.2, 1)'
const MOTION_EASE: [number, number, number, number] = [0.4, 0, 0.2, 1]

export function CelestialBody({
  phase,
  ox,
  oy,
}: {
  phase: Phase
  ox: MotionValue<number>
  oy: MotionValue<number>
}) {
  const uid = useId().replace(/:/g, '')
  const isNight = phase === 'night'
  const sun = !isNight ? SUN_SPECS[phase] : null

  const sunDiscGrad = `sun-disc-${uid}`
  const sunCoronaGrad = `sun-corona-${uid}`
  const sunRayGrad = `sun-ray-${uid}`
  const sunBlur = `sun-blur-${uid}`
  const moonDiscGrad = `moon-disc-${uid}`
  const moonShadowGrad = `moon-shadow-${uid}`
  const moonClip = `moon-clip-${uid}`
  const moonMariaBlur = `moon-maria-${uid}`

  const stopTransition = { transition: `stop-color ${COLOR_EASE}` }

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <AnimatePresence initial={false}>
        {/* ── THE SUN (East Sunrise -> High Midday -> West Sunset) ──────────── */}
        {sun && (
          <motion.div
            key="sun"
            className="absolute"
            style={{ x: ox, y: oy }}
            initial={{
              left: `${sun.x}%`,
              top: `${sun.y + 9}%`,
              opacity: 0,
              scale: 0.86,
            }}
            animate={{
              left: `${sun.x}%`,
              top: `${sun.y}%`,
              opacity: sun.overallOpacity,
              scale: 1,
            }}
            exit={{
              left: `${Math.min(96, sun.x + 6)}%`,
              top: `${sun.y + 10}%`,
              opacity: 0,
              scale: 0.84,
            }}
            transition={{
              left: { duration: 2.1, ease: MOTION_EASE },
              top: { duration: 2.0, ease: MOTION_EASE },
              opacity: { duration: 1.7, ease: MOTION_EASE },
              scale: { duration: 1.8, ease: MOTION_EASE },
            }}
          >
            {/* Subtle outer atmospheric scatter halo */}
            <div
              className="absolute left-0 top-0 -translate-x-1/2 -translate-y-1/2 rounded-full blur-[38px]"
              style={{
                width: sun.haloSize,
                height: sun.haloSize,
                backgroundColor: sun.haloInner,
                opacity: sun.haloOpacity,
                mixBlendMode: 'screen',
                transition: `background-color ${COLOR_EASE}, width ${COLOR_EASE}, height ${COLOR_EASE}, opacity ${COLOR_EASE}`,
              }}
            />

            {/* Delicate, slowly rotating atmospheric solar rays */}
            <motion.svg
              viewBox="0 0 200 200"
              className="absolute left-0 top-0 -translate-x-1/2 -translate-y-1/2 overflow-visible"
              style={{
                width: sun.discSize * 3.1,
                height: sun.discSize * 3.1,
                opacity: sun.raysOpacity,
                mixBlendMode: 'screen',
                transition: `width ${COLOR_EASE}, height ${COLOR_EASE}, opacity ${COLOR_EASE}`,
              }}
              animate={{ rotate: 360 }}
              transition={{ duration: 140, repeat: Infinity, ease: 'linear' }}
            >
              <defs>
                <linearGradient id={sunRayGrad} x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor={sun.rayColor} stopOpacity="0" style={stopTransition} />
                  <stop offset="58%" stopColor={sun.rayColor} stopOpacity="0.72" style={stopTransition} />
                  <stop offset="100%" stopColor={sun.rayColor} stopOpacity="0" style={stopTransition} />
                </linearGradient>
                <filter id={sunBlur} x="-30%" y="-30%" width="160%" height="160%">
                  <feGaussianBlur stdDeviation="1.8" />
                </filter>
              </defs>
              <g filter={`url(#${sunBlur})`}>
                {Array.from({ length: 12 }, (_, i) => {
                  const angle = i * 30
                  const major = i % 2 === 0
                  return (
                    <polygon
                      key={i}
                      points={major ? '100,10 103.2,94 96.8,94' : '100,32 102.2,94 97.8,94'}
                      fill={`url(#${sunRayGrad})`}
                      opacity={major ? 0.85 : 0.48}
                      transform={`rotate(${angle} 100 100)`}
                    />
                  )
                })}
              </g>
            </motion.svg>

            {/* Self-luminous solar disc with soft golden corona bloom */}
            <svg
              viewBox="0 0 120 120"
              className="absolute left-0 top-0 -translate-x-1/2 -translate-y-1/2 overflow-visible"
              style={{
                width: sun.discSize * 1.45,
                height: sun.discSize * 1.45,
                transition: `width ${COLOR_EASE}, height ${COLOR_EASE}`,
              }}
            >
              <defs>
                <radialGradient id={sunCoronaGrad} cx="50%" cy="50%" r="50%">
                  <stop offset="52%" stopColor={sun.midColor} stopOpacity="0.72" style={stopTransition} />
                  <stop offset="74%" stopColor={sun.coronaColor} stopOpacity="0.32" style={stopTransition} />
                  <stop offset="100%" stopColor={sun.coronaColor} stopOpacity="0" style={stopTransition} />
                </radialGradient>
                <radialGradient id={sunDiscGrad} cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor={sun.coreColor} style={stopTransition} />
                  <stop offset="62%" stopColor={sun.midColor} style={stopTransition} />
                  <stop offset="92%" stopColor={sun.limbColor} style={stopTransition} />
                  <stop offset="100%" stopColor={sun.limbColor} stopOpacity="0.85" style={stopTransition} />
                </radialGradient>
              </defs>

              <circle cx="60" cy="60" r="56" fill={`url(#${sunCoronaGrad})`} style={{ mixBlendMode: 'screen' }} />
              <circle cx="60" cy="60" r="34" fill={`url(#${sunDiscGrad})`} />
            </svg>
          </motion.div>
        )}

        {/* ── THE FULL MOON (Rises from East-upward at dusk, sets toward West at dawn) ── */}
        {isNight && (
          <motion.div
            key="moon"
            className="absolute"
            style={{ x: ox, y: oy }}
            initial={{
              left: `${MOON_POS.x - 6}%`,
              top: `${MOON_POS.y + 8}%`,
              opacity: 0,
              scale: 0.86,
            }}
            animate={{
              left: `${MOON_POS.x}%`,
              top: `${MOON_POS.y}%`,
              opacity: 0.9,
              scale: 1,
            }}
            exit={{
              left: `${MOON_POS.x + 8}%`,
              top: `${MOON_POS.y + 9}%`,
              opacity: 0,
              scale: 0.86,
            }}
            transition={{
              left: { duration: 2.0, ease: MOTION_EASE },
              top: { duration: 2.0, ease: MOTION_EASE },
              opacity: { duration: 1.7, ease: MOTION_EASE },
              scale: { duration: 1.8, ease: MOTION_EASE },
            }}
          >
            {/* Subtle silver-blue moonlight atmospheric glow */}
            <div
              className="absolute left-0 top-0 -translate-x-1/2 -translate-y-1/2 rounded-full blur-[30px]"
              style={{
                width: 195,
                height: 195,
                backgroundColor: 'hsl(204 52% 82%)',
                opacity: 0.28,
                mixBlendMode: 'screen',
              }}
            />
            <div
              className="absolute left-0 top-0 -translate-x-1/2 -translate-y-1/2 rounded-full blur-[11px]"
              style={{
                width: 84,
                height: 84,
                backgroundColor: 'hsl(200 65% 90%)',
                opacity: 0.26,
                mixBlendMode: 'screen',
              }}
            />

            {/* Sculpted painterly Full Moon */}
            <svg
              viewBox="0 0 100 100"
              className="absolute left-0 top-0 h-[52px] w-[52px] -translate-x-1/2 -translate-y-1/2 overflow-visible"
            >
              <defs>
                <radialGradient id={moonDiscGrad} cx="46%" cy="44%" r="56%">
                  <stop offset="0%" stopColor="hsl(206 58% 97%)" />
                  <stop offset="56%" stopColor="hsl(208 38% 89%)" />
                  <stop offset="86%" stopColor="hsl(214 30% 77%)" />
                  <stop offset="100%" stopColor="hsl(220 34% 64%)" />
                </radialGradient>

                <radialGradient id={moonShadowGrad} cx="50%" cy="50%" r="50%">
                  <stop offset="72%" stopColor="hsl(222 38% 24%)" stopOpacity="0" />
                  <stop offset="100%" stopColor="hsl(228 45% 18%)" stopOpacity="0.28" />
                </radialGradient>

                <clipPath id={moonClip}>
                  <circle cx="50" cy="50" r="42" />
                </clipPath>

                <filter id={moonMariaBlur} x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="1.7" />
                </filter>
              </defs>

              <circle cx="50" cy="50" r="42" fill={`url(#${moonDiscGrad})`} />

              <g clipPath={`url(#${moonClip})`}>
                <g filter={`url(#${moonMariaBlur})`} fill="hsl(218 26% 54%)">
                  <path
                    d="M20 34C24 24 38 20 46 26C52 31 50 42 42 46C35 49 34 58 26 57C18 56 16 44 20 34Z"
                    opacity="0.27"
                  />
                  <path
                    d="M52 28C60 24 72 28 74 37C76 45 68 53 60 52C52 51 47 44 48 36C48 32 50 29 52 28Z"
                    opacity="0.24"
                  />
                  <path
                    d="M64 52C71 50 79 56 77 64C75 71 66 74 60 69C55 65 57 54 64 52Z"
                    opacity="0.21"
                  />
                  <ellipse cx="77" cy="40" rx="5.5" ry="4.5" opacity="0.25" />
                  <path
                    d="M32 62C40 58 51 62 53 70C55 77 46 83 37 80C29 77 26 66 32 62Z"
                    opacity="0.19"
                  />
                </g>

                <circle cx="43" cy="74" r="2.0" fill="hsl(206 70% 97%)" opacity="0.4" />
                <circle cx="38" cy="46" r="1.6" fill="hsl(206 70% 97%)" opacity="0.36" />
                <circle cx="62" cy="36" r="1.3" fill="hsl(206 70% 97%)" opacity="0.3" />

                <circle cx="50" cy="50" r="42" fill={`url(#${moonShadowGrad})`} />

                <circle
                  cx="50"
                  cy="50"
                  r="41.4"
                  fill="none"
                  stroke="hsl(204 80% 98%)"
                  strokeWidth="1.2"
                  opacity="0.48"
                />
              </g>
            </svg>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
