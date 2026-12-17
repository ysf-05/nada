import { useEffect, useId, useRef, useState } from 'react'
import { motion, useInView } from 'framer-motion'
import type { Phase } from '@/components/sky/Sky'

/**
 * Refined architectural cross-section of Thamad's passive desert hydrogel water harvester.
 * Uses ONE consistent, painterly brushed-bronze / dark-desert-slate & borosilicate glass
 * material palette that harmonizes with Al Dhafra's oil-painted dunes across every sky phase.
 */
export function TrayArt({ phase, className }: { phase: Phase; className?: string }) {
  const uid = useId().replace(/:/g, '')
  const wrapRef = useRef<HTMLDivElement>(null)
  const inView = useInView(wrapRef, { amount: 0.25 })

  const lidOpen = phase === 'sunset' || phase === 'night'
  const swell = phase === 'sunset' ? 0.22 : phase === 'night' ? 0.88 : phase === 'sunrise' ? 1 : 0.42
  const gelTopY = 148 - 17 * swell
  const gelPath = `M66 150 Q154 ${gelTopY} 242 150 L238 166 L70 166 Z`
  const gelSurfacePath = `M68 150 Q154 ${gelTopY} 240 150`
  const ease = [0.4, 0, 0.2, 1] as const

  // Gradual daytime cup fill synced with inView; resets cleanly when out of frame or not in day phase
  const [fillPct, setFillPct] = useState(0)
  useEffect(() => {
    if (phase !== 'day' || !inView) {
      setFillPct(0)
      return
    }
    const startDelay = setTimeout(() => {
      setFillPct(0.08)
    }, 350)
    const id = setInterval(() => {
      setFillPct((prev) => (prev >= 0.84 ? 0.84 : Math.min(0.84, prev + 0.055)))
    }, 650)
    return () => {
      clearTimeout(startDelay)
      clearInterval(id)
    }
  }, [phase, inView])

  const cupInnerTop = 168
  const cupInnerBottom = 193
  const cupLiquidHeight = (cupInnerBottom - cupInnerTop) * fillPct
  const cupLiquidY = cupInnerBottom - cupLiquidHeight

  // Inner condensation beads strictly along the inner underside of the borosilicate dome
  const innerBeads = [0.22, 0.34, 0.46, 0.58, 0.7, 0.81].map((t) => {
    const x = 56 + 196 * t
    const y = 148 - 180 * t * (1 - t) + 7
    return { x, y, r: t > 0.65 ? 2.0 : 1.5, delay: t * 1.6 }
  })

  return (
    <div ref={wrapRef} className={className}>
      <svg viewBox="0 -14 330 226" className="h-auto w-full overflow-visible" role="img" aria-label="Hydrogel water harvesting tray">
        <defs>
          {/* Soft diffused ambient ground shadow */}
          <radialGradient id={`${uid}-shadow`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="hsl(24 45% 4%)" stopOpacity="0.46" />
            <stop offset="55%" stopColor="hsl(24 40% 5%)" stopOpacity="0.16" />
            <stop offset="100%" stopColor="hsl(24 40% 5%)" stopOpacity="0" />
          </radialGradient>

          {/* Tight foot contact occlusion shadow */}
          <radialGradient id={`${uid}-footShadow`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="hsl(24 55% 3%)" stopOpacity="0.68" />
            <stop offset="65%" stopColor="hsl(24 45% 5%)" stopOpacity="0.2" />
            <stop offset="100%" stopColor="hsl(24 45% 5%)" stopOpacity="0" />
          </radialGradient>

          {/* Feathered organic solar glow */}
          <radialGradient id={`${uid}-sunGlow`} cx="55%" cy="18%" r="56%">
            <stop offset="0%" stopColor="hsl(38 88% 76%)" stopOpacity="0.28" />
            <stop offset="45%" stopColor="hsl(34 80% 66%)" stopOpacity="0.1" />
            <stop offset="100%" stopColor="hsl(30 75% 60%)" stopOpacity="0" />
          </radialGradient>

          <linearGradient id={`${uid}-ray`} x1="0.7" y1="0" x2="0.3" y2="1">
            <stop offset="0%" stopColor="hsl(40 90% 84%)" stopOpacity="0.18" />
            <stop offset="55%" stopColor="hsl(36 80% 72%)" stopOpacity="0.06" />
            <stop offset="100%" stopColor="hsl(36 80% 72%)" stopOpacity="0" />
          </linearGradient>

          {/* Cool night dew haze */}
          <radialGradient id={`${uid}-dewGlow`} cx="50%" cy="60%" r="48%">
            <stop offset="0%" stopColor="hsl(186 48% 68%)" stopOpacity="0.16" />
            <stop offset="60%" stopColor="hsl(192 42% 54%)" stopOpacity="0.05" />
            <stop offset="100%" stopColor="hsl(192 42% 54%)" stopOpacity="0" />
          </radialGradient>

          {/* Consistent brushed dark-bronze / oxidized desert-slate chassis (one timeless tray across all skies) */}
          <linearGradient id={`${uid}-chassis`} x1="0" y1="0" x2="0.15" y2="1">
            <stop offset="0%" stopColor="hsl(30 22% 26%)" />
            <stop offset="28%" stopColor="hsl(28 19% 19%)" />
            <stop offset="72%" stopColor="hsl(26 20% 13%)" />
            <stop offset="100%" stopColor="hsl(24 24% 9%)" />
          </linearGradient>

          {/* Burnished warm brass rim trim */}
          <linearGradient id={`${uid}-brass`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="hsl(35 42% 48%)" />
            <stop offset="30%" stopColor="hsl(38 56% 74%)" />
            <stop offset="65%" stopColor="hsl(34 45% 58%)" />
            <stop offset="100%" stopColor="hsl(30 35% 40%)" />
          </linearGradient>

          {/* Realistic muted mineral-teal hydrogel bed (consistent across all phases, painterly depth) */}
          <linearGradient id={`${uid}-gel`} x1="0.1" y1="0" x2="0.15" y2="1">
            <stop offset="0%" stopColor="hsl(184 34% 58%)" stopOpacity="0.88" />
            <stop offset="45%" stopColor="hsl(190 36% 40%)" stopOpacity="0.9" />
            <stop offset="100%" stopColor="hsl(204 38% 22%)" stopOpacity="0.95" />
          </linearGradient>

          {/* Hand-blown borosilicate optical glass dome */}
          <linearGradient id={`${uid}-dome`} x1="0.15" y1="0" x2="0.85" y2="1">
            <stop offset="0%" stopColor="hsl(38 45% 94%)" stopOpacity="0.22" />
            <stop offset="38%" stopColor="hsl(195 30% 88%)" stopOpacity="0.07" />
            <stop offset="75%" stopColor="hsl(35 30% 80%)" stopOpacity="0.04" />
            <stop offset="100%" stopColor="hsl(36 40% 86%)" stopOpacity="0.12" />
          </linearGradient>

          {/* Pure harvested desert water inside beaker */}
          <linearGradient id={`${uid}-water`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="hsl(188 48% 76%)" stopOpacity="0.86" />
            <stop offset="100%" stopColor="hsl(198 46% 48%)" stopOpacity="0.82" />
          </linearGradient>

          {/* Borosilicate laboratory beaker glass */}
          <linearGradient id={`${uid}-glassCup`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="hsl(38 50% 94%)" stopOpacity="0.2" />
            <stop offset="28%" stopColor="hsl(195 25% 90%)" stopOpacity="0.04" />
            <stop offset="78%" stopColor="hsl(38 30% 90%)" stopOpacity="0.06" />
            <stop offset="100%" stopColor="hsl(38 50% 94%)" stopOpacity="0.22" />
          </linearGradient>

          <clipPath id={`${uid}-cupClip`}>
            <path d="M265 167 L291 167 L287 193 L269 193 Z" />
          </clipPath>

          <clipPath id={`${uid}-domeClip`}>
            <path d="M58 148 Q154 62 250 148 Z" />
          </clipPath>
        </defs>

        {/* Soft organic ambient solar rays in daytime */}
        <motion.g initial={false} animate={{ opacity: phase === 'day' ? 1 : 0 }} transition={{ duration: 1.2 }}>
          <ellipse cx="176" cy="86" rx="145" ry="82" fill={`url(#${uid}-sunGlow)`} />
          <polygon points="150,12 204,12 162,148 104,148" fill={`url(#${uid}-ray)`} />
          <polygon points="212,16 254,16 218,148 176,148" fill={`url(#${uid}-ray)`} opacity="0.7" />
        </motion.g>

        {/* Soft cool night dew haze above open tray */}
        <motion.ellipse
          cx="154"
          cy="118"
          rx="125"
          ry="64"
          fill={`url(#${uid}-dewGlow)`}
          initial={false}
          animate={{ opacity: phase === 'night' ? 1 : 0 }}
          transition={{ duration: 1.2 }}
        />

        {/* Grounded contact occlusion shadows directly flush under the legs and beaker (unified plane y=194) */}
        <ellipse cx="154" cy="195" rx="96" ry="5.5" fill={`url(#${uid}-shadow)`} opacity="0.65" />
        <ellipse cx="83" cy="194.5" rx="14" ry="2.6" fill={`url(#${uid}-footShadow)`} />
        <ellipse cx="225" cy="194.5" rx="14" ry="2.6" fill={`url(#${uid}-footShadow)`} />
        <ellipse cx="278" cy="194.5" rx="17" ry="3.2" fill={`url(#${uid}-footShadow)`} />

        {/* Tapered oxidized-bronze leveling legs sitting flush on the ground plane (y=184..194) */}
        <g>
          <path d="M79 184 L87 184 L86 193 L80 193 Z" fill="hsl(26 20% 15%)" stroke="hsl(36 40% 66% / .32)" strokeWidth="0.7" />
          <rect x="76" y="192" width="14" height="2.4" rx="1.1" fill="hsl(24 24% 10%)" stroke="hsl(36 42% 68% / .28)" strokeWidth="0.6" />
          <path d="M221 184 L229 184 L228 193 L222 193 Z" fill="hsl(26 20% 15%)" stroke="hsl(36 40% 66% / .32)" strokeWidth="0.7" />
          <rect x="218" y="192" width="14" height="2.4" rx="1.1" fill="hsl(24 24% 10%)" stroke="hsl(36 42% 68% / .28)" strokeWidth="0.6" />
        </g>

        {/* Sculpted dark-bronze architectural tray body */}
        <path
          d="M50 148 L258 148 L245 184 L63 184 Z"
          fill={`url(#${uid}-chassis)`}
          stroke={`url(#${uid}-brass)`}
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        {/* Recessed machined bevel panel & subtle thermal ribs on front chassis wall */}
        <path d="M68 172 L240 172 L236 180 L72 180 Z" fill="hsl(24 24% 8% / .55)" stroke="hsl(36 40% 70% / .16)" strokeWidth="0.6" />
        {[112, 134, 154, 174, 196].map((x) => (
          <line key={x} x1={x} y1="174.5" x2={x} y2="177.5" stroke="hsl(36 42% 72% / .22)" strokeWidth="0.9" strokeLinecap="round" />
        ))}
        {/* Subtle brass corner rivets */}
        <circle cx="62" cy="155" r="1.1" fill="hsl(36 50% 72% / .55)" />
        <circle cx="246" cy="155" r="1.1" fill="hsl(36 50% 72% / .55)" />

        {/* Inner dark tray well */}
        <path d="M62 150 L246 150 L239 169 L69 169 Z" fill="hsl(26 28% 7% / .9)" />
        {/* Burnished brass top rim lip */}
        <line x1="51" y1="148.5" x2="257" y2="148.5" stroke={`url(#${uid}-brass)`} strokeWidth="1.5" />

        {/* Translucent mineral-teal hygroscopic hydrogel bed */}
        <motion.path
          d={gelPath}
          initial={false}
          fill={`url(#${uid}-gel)`}
          animate={{ d: gelPath }}
          transition={{ duration: 1.4, ease }}
        />
        {/* Subtle organic meniscus sheen along top of hydrogel */}
        <motion.path
          d={gelSurfacePath}
          initial={false}
          fill="none"
          stroke="hsl(184 48% 82% / .58)"
          strokeWidth="1.15"
          animate={{ d: gelSurfacePath }}
          transition={{ duration: 1.4, ease }}
        />

        {/* Delicate moisture micro-beads inside the hydrogel */}
        {[88, 114, 140, 168, 196, 222].map((x, i) => (
          <motion.circle
            key={x}
            cx={x}
            cy={155 - (i % 2) * 3}
            r="1.35"
            fill="hsl(185 60% 88%)"
            initial={false}
            animate={{ opacity: swell > 0.6 ? 0.55 : 0.12 }}
            transition={{ duration: 0.9, delay: i * 0.06 }}
          />
        ))}

        {/* SUNSET ONLY: delicate warm desert breeze streamlines drifting across open tray */}
        {phase === 'sunset' && (
          <g opacity="0.52">
            {[
              { y: 112, x0: 76, x1: 186, d: 3.4, delay: 0 },
              { y: 124, x0: 118, x1: 232, d: 3.8, delay: 0.9 },
              { y: 102, x0: 102, x1: 196, d: 4.1, delay: 1.6 },
            ].map((w, i) => (
              <motion.path
                key={i}
                d={`M${w.x0} ${w.y} Q${(w.x0 + w.x1) / 2} ${w.y - 5} ${w.x1} ${w.y}`}
                fill="none"
                stroke="hsl(34 65% 82% / .52)"
                strokeWidth="1"
                strokeLinecap="round"
                initial={{ pathLength: 0, opacity: 0, x: -12 }}
                animate={{ pathLength: [0, 0.7, 0], opacity: [0, 0.65, 0], x: [-12, 18, 34] }}
                transition={{ duration: w.d, delay: w.delay, repeat: Infinity, ease: 'easeInOut' }}
              />
            ))}
          </g>
        )}

        {/* NIGHT ONLY: atmospheric dew vapor & droplets descending into the open hydrogel */}
        {phase === 'night' && (
          <g>
            {[
              { x: 92, delay: 0, dur: 2.3 },
              { x: 122, delay: 0.55, dur: 2.6 },
              { x: 154, delay: 0.25, dur: 2.2 },
              { x: 186, delay: 0.85, dur: 2.5 },
              { x: 214, delay: 1.2, dur: 2.4 },
            ].map((d) => (
              <g key={d.x}>
                <motion.line
                  x1={d.x}
                  y1={70}
                  x2={d.x}
                  y2={86}
                  stroke="hsl(186 58% 84% / .42)"
                  strokeWidth="1"
                  strokeLinecap="round"
                  initial={{ y: 0, opacity: 0 }}
                  animate={{ y: [0, 56], opacity: [0, 0.7, 0] }}
                  transition={{ duration: d.dur, delay: d.delay, repeat: Infinity, ease: 'easeIn' }}
                />
                <motion.circle
                  cx={d.x}
                  cy={84}
                  r="1.9"
                  fill="hsl(188 70% 88%)"
                  initial={{ y: 0, opacity: 0, scale: 0.6 }}
                  animate={{ y: [0, 54], opacity: [0, 0.9, 0], scale: [0.6, 1, 0.5] }}
                  transition={{ duration: d.dur, delay: d.delay, repeat: Infinity, ease: 'easeIn' }}
                />
                <motion.ellipse
                  cx={d.x}
                  cy={142}
                  rx="2"
                  ry="0.8"
                  fill="none"
                  stroke="hsl(186 65% 86%)"
                  strokeWidth="0.85"
                  initial={{ rx: 2, opacity: 0 }}
                  animate={{ rx: [2, 10], opacity: [0, 0.55, 0] }}
                  transition={{ duration: d.dur, delay: d.delay + d.dur * 0.78, repeat: Infinity, ease: 'easeOut' }}
                />
              </g>
            ))}
          </g>
        )}

        {/* DAY ONLY: warm rising vapor wisps strictly inside the sealed borosilicate dome */}
        {phase === 'day' && (
          <g clipPath={`url(#${uid}-domeClip)`}>
            {[106, 138, 170, 202].map((x, i) => (
              <motion.path
                key={x}
                d={`M${x} 144 Q${x - 4} 126 ${x + 3} 108`}
                fill="none"
                stroke="hsl(38 65% 90% / .32)"
                strokeWidth="1.05"
                strokeLinecap="round"
                initial={{ y: 6, opacity: 0 }}
                animate={{ y: [6, -18], opacity: [0, 0.52, 0] }}
                transition={{ duration: 2.8 + i * 0.25, delay: i * 0.45, repeat: Infinity, ease: 'easeOut' }}
              />
            ))}
          </g>
        )}

        {/* Hinged curved borosilicate optical glass condensation dome */}
        <motion.g
          style={{ originX: '56px', originY: '148px', transformBox: 'view-box' }}
          initial={false}
          animate={{ rotate: lidOpen ? -44 : 0 }}
          transition={{ duration: 1.35, ease }}
        >
          <path
            d="M56 148 Q154 58 252 148"
            fill={`url(#${uid}-dome)`}
            stroke="hsl(38 45% 88% / .62)"
            strokeWidth="1.35"
          />
          {/* Subtle inner glass wall thickness line */}
          <path
            d="M60 147 Q154 63 248 147"
            fill="none"
            stroke="hsl(38 55% 94% / .2)"
            strokeWidth="0.7"
          />
          {/* Curved optical specular highlight */}
          <path
            d="M76 136 Q144 77 216 122"
            fill="none"
            stroke="hsl(38 70% 96% / .32)"
            strokeWidth="1.1"
            strokeLinecap="round"
          />
          {/* Subtle brass rim seal bead */}
          <circle cx="251" cy="147" r="2.1" fill="hsl(36 48% 66%)" stroke="hsl(24 25% 12%)" strokeWidth="0.7" />
        </motion.g>

        {/* Machined brass hinge assembly at left rim */}
        <circle cx="56" cy="148" r="3.4" fill="hsl(28 24% 18%)" stroke="hsl(36 52% 72%)" strokeWidth="1.05" />
        <circle cx="56" cy="148" r="1.2" fill="hsl(38 60% 80%)" />

        {/* DAY ONLY: inner dome condensation beads + burnished brass condensate channel + beaker drip */}
        <motion.g initial={false} animate={{ opacity: phase === 'day' ? 1 : 0 }} transition={{ duration: 0.9 }}>
          {innerBeads.map((b, i) => (
            <motion.circle
              key={i}
              cx={b.x}
              cy={b.y}
              r={b.r}
              fill="hsl(190 70% 92%)"
              initial={false}
              animate={{ opacity: phase === 'day' ? [0.42, 0.9, 0.42] : 0 }}
              transition={{ duration: 2.4, delay: b.delay, repeat: Infinity, ease: 'easeInOut' }}
            />
          ))}

          {/* Fine brass condensate drainage spout aligned cleanly over beaker center (x=278) */}
          <path
            d="M245 146 L277 162"
            stroke={`url(#${uid}-brass)`}
            strokeWidth="2.1"
            strokeLinecap="round"
          />

          {/* Falling drop from spout tip (277,163) straight into the center of the glass beaker */}
          {phase === 'day' && inView && (
            <motion.path
              d="M277 163 C278.7 166 278.7 168 277 168 C275.3 168 275.3 166 277 163 Z"
              fill="hsl(188 70% 90%)"
              initial={{ y: 0, opacity: 0 }}
              animate={{
                y: [0, Math.max(8, cupLiquidY - 166)],
                opacity: [0, 1, 1, 0],
              }}
              transition={{ duration: 1.3, repeat: Infinity, ease: 'easeIn' }}
            />
          )}
        </motion.g>

        {/* Borosilicate graduated laboratory beaker resting flush on y=194 */}
        <g>
          <g clipPath={`url(#${uid}-cupClip)`}>
            <motion.rect
              x="263"
              y={cupLiquidY}
              width="30"
              height={Math.max(0.1, cupLiquidHeight)}
              initial={false}
              fill={`url(#${uid}-water)`}
              animate={{ y: cupLiquidY, height: Math.max(0.1, cupLiquidHeight) }}
              transition={{ duration: 0.55, ease: 'easeOut' }}
            />
            {fillPct > 0.02 && (
              <motion.line
                x1="265"
                x2="291"
                y1={cupLiquidY}
                y2={cupLiquidY}
                initial={false}
                animate={{ y1: cupLiquidY, y2: cupLiquidY }}
                transition={{ duration: 0.55, ease: 'easeOut' }}
                stroke="hsl(188 75% 92% / .82)"
                strokeWidth="1.15"
              />
            )}
          </g>

          <path
            d="M264 166 L292 166 L288 194 L268 194 Z"
            fill={`url(#${uid}-glassCup)`}
            stroke="hsl(38 45% 86% / .58)"
            strokeWidth="1.15"
            strokeLinejoin="round"
          />
          <line x1="263" y1="166" x2="293" y2="166" stroke="hsl(38 55% 92% / .65)" strokeWidth="1.1" strokeLinecap="round" />
          <line x1="283" y1="173" x2="288" y2="173" stroke="hsl(38 45% 88% / .38)" strokeWidth="0.8" />
          <line x1="284" y1="180" x2="288" y2="180" stroke="hsl(38 45% 88% / .38)" strokeWidth="0.8" />
          <line x1="283" y1="187" x2="287" y2="187" stroke="hsl(38 45% 88% / .38)" strokeWidth="0.8" />
        </g>
      </svg>
    </div>
  )
}
