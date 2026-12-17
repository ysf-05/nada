import { useEffect, useMemo, useState } from 'react'
import { useSite } from '../lib/SiteContext'
import { solarElevation } from '../../model/sun'
import { skyFor } from './skyPalette'

/** Optional ?sky=HH:MM previews the sky at that time today, Asia/Dubai (UTC+4, no DST). */
function previewDate(): Date | null {
  const m = new URLSearchParams(location.search).get('sky')?.match(/^(\d{1,2}):(\d{2})$/)
  if (!m) return null
  const d = new Date()
  d.setUTCHours(+m[1] - 4, +m[2], 0, 0)
  return d
}

// Deterministic star field
const STARS = Array.from({ length: 90 }, (_, i) => {
  const r = (n: number) => { const x = Math.sin(i * 127.1 + n * 311.7) * 43758.5453; return x - Math.floor(x) }
  return { x: r(1) * 100, y: r(2) * 62, s: 0.4 + r(3) * 1.1, o: 0.35 + r(4) * 0.65, d: 3 + r(5) * 6 }
})

export function Sky() {
  const { site } = useSite()
  const [now, setNow] = useState(() => previewDate() ?? new Date())

  useEffect(() => {
    if (previewDate()) return
    const id = setInterval(() => setNow(new Date()), 60_000)
    return () => clearInterval(id)
  }, [])

  const el = solarElevation(now, site.lat, site.lon)
  const c = useMemo(() => skyFor(el), [el])

  return (
    <div aria-hidden="true" className="fixed inset-0 -z-10 overflow-hidden" data-elevation={el.toFixed(1)}>
      <div
        className="absolute inset-0 transition-[background] duration-[3000ms]"
        style={{ background: `linear-gradient(180deg, ${c.top} 0%, ${c.mid} 55%, ${c.low} 82%, ${c.low} 100%)` }}
      />
      {/* Horizon glow */}
      <div
        className="absolute inset-x-0 bottom-0 h-[55%]"
        style={{
          opacity: c.glow,
          background: 'radial-gradient(120% 70% at 50% 100%, rgb(227 168 87 / 0.75), rgb(201 146 130 / 0.25) 45%, transparent 75%)',
        }}
      />
      {/* Stars */}
      <svg className="absolute inset-0 h-full w-full" style={{ opacity: c.stars }} preserveAspectRatio="none">
        {STARS.map((s, i) => (
          <circle
            key={i}
            cx={`${s.x}%`}
            cy={`${s.y}%`}
            r={s.s}
            fill="#f2ebdd"
            style={{ ['--o' as string]: s.o, opacity: s.o, animation: `twinkle ${s.d}s ease-in-out ${i % 7}s infinite` }}
          />
        ))}
      </svg>
      {/* Dunes: three layers, far to near */}
      <svg className="absolute inset-x-0 bottom-0 h-[26vh] min-h-40 w-full" viewBox="0 0 1440 300" preserveAspectRatio="none">
        <path fill={c.dune[0]} d="M0 150 C 180 95, 330 120, 470 132 S 760 70, 940 104 S 1250 150, 1440 112 L1440 300 L0 300 Z" />
        <path fill={c.dune[1]} d="M0 205 C 150 168, 300 160, 450 188 S 720 222, 880 176 S 1180 140, 1440 190 L1440 300 L0 300 Z" />
        <path fill={c.dune[2]} d="M0 262 C 240 232, 420 228, 610 252 S 980 286, 1160 248 S 1360 236, 1440 250 L1440 300 L0 300 Z" />
      </svg>
    </div>
  )
}
