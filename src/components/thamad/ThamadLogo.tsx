import { useId } from 'react'
import { useSky, type Phase } from '@/components/sky/Sky'
import { cn } from '@/lib/utils'

interface LogoPalette {
  halo: string
  ringOuter: string
  ringAccent: string
  dropTop: string
  dropMid: string
  dropBottom: string
  dropStroke: string
  duneTop: string
  duneBottom: string
  glint: string
  wordmarkAr: string
}

export const LOGO_PALETTES: Record<Phase, LogoPalette> = {
  sunset: {
    halo: 'hsl(24 92% 58% / 0.36)',
    ringOuter: 'hsl(32 88% 72% / 0.72)',
    ringAccent: 'hsl(22 95% 68%)',
    dropTop: 'hsl(40 98% 82%)',
    dropMid: 'hsl(24 90% 62%)',
    dropBottom: 'hsl(342 54% 38%)',
    dropStroke: 'hsl(38 92% 84% / 0.85)',
    duneTop: 'hsl(36 96% 78% / 0.92)',
    duneBottom: 'hsl(18 82% 48% / 0.88)',
    glint: 'hsl(44 100% 94%)',
    wordmarkAr: 'hsl(30 92% 74%)',
  },
  night: {
    halo: 'hsl(180 68% 58% / 0.32)',
    ringOuter: 'hsl(190 58% 78% / 0.68)',
    ringAccent: 'hsl(176 68% 68%)',
    dropTop: 'hsl(192 80% 88%)',
    dropMid: 'hsl(178 64% 58%)',
    dropBottom: 'hsl(224 58% 30%)',
    dropStroke: 'hsl(188 76% 86% / 0.82)',
    duneTop: 'hsl(182 76% 78% / 0.9)',
    duneBottom: 'hsl(214 56% 42% / 0.88)',
    glint: 'hsl(200 85% 96%)',
    wordmarkAr: 'hsl(176 64% 72%)',
  },
  sunrise: {
    halo: 'hsl(346 82% 68% / 0.34)',
    ringOuter: 'hsl(352 72% 80% / 0.72)',
    ringAccent: 'hsl(344 82% 74%)',
    dropTop: 'hsl(26 96% 86%)',
    dropMid: 'hsl(344 76% 66%)',
    dropBottom: 'hsl(274 44% 40%)',
    dropStroke: 'hsl(22 92% 88% / 0.85)',
    duneTop: 'hsl(18 92% 82% / 0.92)',
    duneBottom: 'hsl(334 62% 50% / 0.88)',
    glint: 'hsl(30 100% 96%)',
    wordmarkAr: 'hsl(348 80% 78%)',
  },
  day: {
    halo: 'hsl(42 94% 64% / 0.34)',
    ringOuter: 'hsl(40 86% 74% / 0.76)',
    ringAccent: 'hsl(42 95% 70%)',
    dropTop: 'hsl(196 86% 80%)',
    dropMid: 'hsl(186 58% 54%)',
    dropBottom: 'hsl(36 82% 50%)',
    dropStroke: 'hsl(44 92% 86% / 0.86)',
    duneTop: 'hsl(44 96% 80% / 0.94)',
    duneBottom: 'hsl(32 84% 52% / 0.9)',
    glint: 'hsl(48 100% 97%)',
    wordmarkAr: 'hsl(40 90% 74%)',
  },
}

const COLOR_TRANSITION = '1500ms cubic-bezier(0.4, 0, 0.2, 1)'

export function ThamadLogo({ className }: { className?: string }) {
  const { phase } = useSky()
  const p = LOGO_PALETTES[phase]
  const uid = useId().replace(/:/g, '')
  const dropGradId = `thamad-drop-${uid}`
  const duneGradId = `thamad-dune-${uid}`
  const clipId = `thamad-clip-${uid}`

  const stopStyle = { transition: `stop-color ${COLOR_TRANSITION}` }
  const strokeStyle = { transition: `stroke ${COLOR_TRANSITION}` }
  const fillStyle = { transition: `fill ${COLOR_TRANSITION}` }

  return (
    <span
      className={cn('relative inline-flex h-9 w-9 shrink-0 items-center justify-center', className)}
      aria-hidden="true"
    >
      {/* Soft ambient phase-matched glow behind emblem */}
      <span
        className="pointer-events-none absolute inset-1 rounded-full blur-[8px] opacity-85 group-hover:opacity-100"
        style={{
          backgroundColor: p.halo,
          transition: `background-color ${COLOR_TRANSITION}, opacity 300ms ease`,
        }}
      />

      <svg
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="relative h-9 w-9 overflow-visible"
      >
        <defs>
          <linearGradient id={dropGradId} x1="20" y1="6.5" x2="20" y2="33.5" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={p.dropTop} style={stopStyle} />
            <stop offset="52%" stopColor={p.dropMid} style={stopStyle} />
            <stop offset="100%" stopColor={p.dropBottom} style={stopStyle} />
          </linearGradient>

          <linearGradient id={duneGradId} x1="10" y1="21" x2="30" y2="34" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={p.duneTop} style={stopStyle} />
            <stop offset="100%" stopColor={p.duneBottom} style={stopStyle} />
          </linearGradient>

          <clipPath id={clipId}>
            <path d="M20 7.2C20 7.2 10.2 18.2 10.2 24.4C10.2 29.8 14.6 33.8 20 33.8C25.4 33.8 29.8 29.8 29.8 24.4C29.8 18.2 20 7.2 20 7.2Z" />
          </clipPath>
        </defs>

        {/* Outer celestial astrolabe ring with subtle hover rotation */}
        <g className="origin-center transition-transform duration-700 ease-out group-hover:rotate-12">
          <path
            d="M8.5 11.2A14.8 14.8 0 0 1 31.5 11.2"
            stroke={p.ringOuter}
            strokeWidth="1.05"
            strokeLinecap="round"
            style={strokeStyle}
          />
          <path
            d="M33.2 26.8A14.8 14.8 0 0 1 6.8 26.8"
            stroke={p.ringOuter}
            strokeWidth="1.05"
            strokeLinecap="round"
            style={strokeStyle}
          />
          {/* Fine horizon compass ticks */}
          <line
            x1="3.4"
            y1="20"
            x2="6.2"
            y2="20"
            stroke={p.ringAccent}
            strokeWidth="1.15"
            strokeLinecap="round"
            style={strokeStyle}
          />
          <line
            x1="33.8"
            y1="20"
            x2="36.6"
            y2="20"
            stroke={p.ringAccent}
            strokeWidth="1.15"
            strokeLinecap="round"
            style={strokeStyle}
          />
          {/* Zenith star bead */}
          <circle cx="20" cy="3.6" r="1.35" fill={p.glint} style={fillStyle} />
        </g>

        {/* Sculptural dew-drop body */}
        <path
          d="M20 7.2C20 7.2 10.2 18.2 10.2 24.4C10.2 29.8 14.6 33.8 20 33.8C25.4 33.8 29.8 29.8 29.8 24.4C29.8 18.2 20 7.2 20 7.2Z"
          fill={`url(#${dropGradId})`}
        />

        {/* Interior Al Dhafra desert dune sweep & luminous crescent glint */}
        <g clipPath={`url(#${clipId})`}>
          {/* Back dune ridge */}
          <path
            d="M8 26.2C12.8 22.8 17.5 23.4 22.2 25.8C25.4 27.4 28.4 26.6 32 24.2V35H8V26.2Z"
            fill={p.dropBottom}
            fillOpacity="0.45"
            style={fillStyle}
          />
          {/* Foreground sweeping desert dune */}
          <path
            d="M8 29.5C13.2 28.8 16.8 25.1 21.8 24.4C25.8 23.9 28.8 25.8 32 27.4V35H8V29.5Z"
            fill={`url(#${duneGradId})`}
          />
          {/* Luminous ridge highlight */}
          <path
            d="M11.2 28.7C15.2 27.4 18.2 24.8 22.1 24.4C25.2 24.1 27.6 25.3 29.6 26.4"
            stroke={p.glint}
            strokeOpacity="0.72"
            strokeWidth="0.95"
            strokeLinecap="round"
            style={strokeStyle}
          />
          {/* Specular dew reflection arc in upper-left of drop */}
          <path
            d="M17.9 12.6C15.8 15.6 13.7 19.2 13.5 22.4"
            stroke={p.glint}
            strokeOpacity="0.78"
            strokeWidth="1.25"
            strokeLinecap="round"
            style={strokeStyle}
          />
          {/* Tiny celestial crescent/sun dot inside upper drop */}
          <circle
            cx="22.4"
            cy="17.8"
            r="1.3"
            fill={p.glint}
            fillOpacity="0.88"
            style={fillStyle}
          />
        </g>

        {/* Crisp glass-rim outline on droplet */}
        <path
          d="M20 7.2C20 7.2 10.2 18.2 10.2 24.4C10.2 29.8 14.6 33.8 20 33.8C25.4 33.8 29.8 29.8 29.8 24.4C29.8 18.2 20 7.2 20 7.2Z"
          stroke={p.dropStroke}
          strokeWidth="1.05"
          strokeLinejoin="round"
          style={strokeStyle}
        />
      </svg>
    </span>
  )
}
