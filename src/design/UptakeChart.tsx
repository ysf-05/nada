import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { scaleLinear, scaleTime } from '@visx/scale'
import { Area, LinePath } from '@visx/shape'
import { curveMonotoneX } from '@visx/curve'
import { useI18n } from '../i18n/I18n'
import { TZ } from '../../model'

export interface ChartPoint {
  time: Date
  low: number
  mid: number
  high: number
  rh?: number
  extrapolated?: boolean
}
export interface MeasuredPoint { time: Date; grams: number }

interface Props {
  points: ChartPoint[]
  measured?: MeasuredPoint[]
  measuredKind?: 'measured' | 'simulated'
  windowStart?: Date
  windowEnd?: Date
  height?: number
  showRh?: boolean
}

const M = { top: 16, side: 44, bottom: 36 }

function Inner({ width, points, measured, measuredKind = 'measured', windowStart, windowEnd, height = 260, showRh = true }: Props & { width: number }) {
  const { t, dir, locale } = useI18n()
  const gid = useId().replace(/:/g, '')
  const [hover, setHover] = useState<number | null>(null)
  const rtl = dir === 'rtl'
  const iw = Math.max(10, width - 2 * M.side)
  const ih = height - M.top - M.bottom

  const t0 = points[0].time, t1 = points[points.length - 1].time
  const x = useMemo(() => scaleTime({ domain: [t0, t1], range: rtl ? [iw, 0] : [0, iw] }), [t0, t1, iw, rtl])
  const shown = (measured ?? []).filter((m) => m.time >= t0 && m.time <= t1)
  const yMax = Math.max(1, ...points.map((p) => p.high), ...shown.map((m) => m.grams))
  const y = useMemo(() => scaleLinear({ domain: [0, yMax * 1.08], range: [ih, 0], nice: true }), [yMax, ih])
  const yRh = useMemo(() => scaleLinear({ domain: [0, 100], range: [ih, 0] }), [ih])

  const hourFmt = (d: Date) => d.toLocaleTimeString(locale, { timeZone: TZ, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
  const xTicks = x.ticks(width < 500 ? 5 : 9)
  const yTicks = y.ticks(4)
  const gramFmt = (n: number) => n.toLocaleString(locale, { maximumFractionDigits: 0 })

  const onMove = (e: React.PointerEvent<SVGRectElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    const px = e.clientX - r.left
    const tt = x.invert(px).getTime()
    let best = 0
    points.forEach((p, i) => { if (Math.abs(+p.time - tt) < Math.abs(+points[best].time - tt)) best = i })
    setHover(best)
  }
  const hp = hover === null ? null : points[hover]
  const axisStart = rtl ? iw + 8 : -8
  const axisEnd = rtl ? -8 : iw + 8

  return (
    <div className="relative" dir="ltr">
      <svg width={width} height={height} role="img" aria-label={t('chart.summary', {
        from: hourFmt(t0), to: hourFmt(t1), g: gramFmt(Math.max(...points.map((p) => p.mid))),
      })}>
        <defs>
          <linearGradient id={`band-${gid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--color-dew)" stopOpacity="0.32" />
            <stop offset="100%" stopColor="var(--color-dew)" stopOpacity="0.08" />
          </linearGradient>
          <pattern id={`unval-${gid}`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="6" stroke="var(--color-ivory)" strokeOpacity="0.09" strokeWidth="2" />
          </pattern>
        </defs>
        <g transform={`translate(${M.side},${M.top})`}>
          {/* uncover window */}
          {windowStart && windowEnd && (
            <rect
              x={Math.min(x(windowStart), x(windowEnd))}
              width={Math.abs(x(windowEnd) - x(windowStart))}
              y={0} height={ih} fill="var(--color-ivory)" fillOpacity="0.045"
            />
          )}
          {/* unvalidated (extrapolated RH) hours */}
          {points.map((p, i) =>
            p.extrapolated && i < points.length - 1 ? (
              <rect key={i} x={Math.min(x(p.time), x(points[i + 1].time))} width={Math.abs(x(points[i + 1].time) - x(p.time))} y={0} height={ih} fill={`url(#unval-${gid})`} />
            ) : null,
          )}
          {/* grid */}
          {yTicks.map((v) => (
            <g key={v}>
              <line x1={0} x2={iw} y1={y(v)} y2={y(v)} stroke="var(--color-ivory)" strokeOpacity="0.1" />
              <text x={axisStart} y={y(v)} dy="0.32em" textAnchor={rtl ? 'start' : 'end'} className="fill-ivory-dim text-[11px] tabular">{gramFmt(v)}</text>
            </g>
          ))}
          {showRh && [0, 50, 100].map((v) => (
            <text key={v} x={axisEnd} y={yRh(v)} dy="0.32em" textAnchor={rtl ? 'end' : 'start'} className="fill-ivory-dim/70 text-[10px] tabular">{v}%</text>
          ))}
          {xTicks.map((d) => (
            <text key={+d} x={x(d)} y={ih + 22} textAnchor="middle" className="fill-ivory-dim text-[11px] tabular">{hourFmt(d)}</text>
          ))}
          <line x1={0} x2={iw} y1={ih} y2={ih} stroke="var(--color-ivory)" strokeOpacity="0.3" />

          {showRh && (
            <LinePath data={points.filter((p) => p.rh !== undefined)} x={(p) => x(p.time)} y={(p) => yRh(p.rh!)}
              stroke="var(--color-ivory)" strokeOpacity="0.45" strokeWidth={1} strokeDasharray="2 4" curve={curveMonotoneX} />
          )}
          <Area data={points} x={(p) => x(p.time)} y0={(p) => y(p.low)} y1={(p) => y(p.high)} fill={`url(#band-${gid})`} curve={curveMonotoneX} />
          <LinePath data={points} x={(p) => x(p.time)} y={(p) => y(p.mid)} stroke="var(--color-dew)" strokeWidth={1.75} curve={curveMonotoneX} />
          {shown.length > 1 && (
            <LinePath data={shown} x={(p) => x(p.time)} y={(p) => y(p.grams)}
              stroke={measuredKind === 'simulated' ? 'var(--color-horizon)' : 'var(--color-ivory)'} strokeWidth={2}
              strokeDasharray={measuredKind === 'simulated' ? '6 3' : undefined} />
          )}
          {hp && (
            <g pointerEvents="none">
              <line x1={x(hp.time)} x2={x(hp.time)} y1={0} y2={ih} stroke="var(--color-ivory)" strokeOpacity="0.5" />
              <circle cx={x(hp.time)} cy={y(hp.mid)} r={3.5} fill="var(--color-dew)" />
            </g>
          )}
          <rect width={iw} height={ih} fill="transparent" onPointerMove={onMove} onPointerDown={onMove} onPointerLeave={() => setHover(null)} style={{ touchAction: 'pan-y' }} />
        </g>
      </svg>
      {hp && (
        <div
          dir={dir}
          className="pointer-events-none absolute top-0 z-10 w-max max-w-[15rem] rounded-md border border-ivory/15 bg-navy/90 px-3 py-2 text-xs leading-relaxed backdrop-blur"
          style={{ left: Math.min(Math.max(0, M.side + x(hp.time) - 90), width - 200) }}
        >
          <p className="tabular font-semibold">{hourFmt(hp.time)}</p>
          <p className="tabular text-dew">{gramFmt(hp.mid)} g <span className="text-ivory-dim">({gramFmt(hp.low)}–{gramFmt(hp.high)})</span></p>
          {hp.rh !== undefined && <p className="tabular text-ivory-dim">{Math.round(hp.rh)}% RH</p>}
          {hp.extrapolated && <p className="mt-1 text-horizon">{t('chart.unvalidated')}</p>}
        </div>
      )}
    </div>
  )
}

export function UptakeChart(props: Props) {
  const { t } = useI18n()
  const ref = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setWidth(Math.round(e.contentRect.width)))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  if (props.points.length < 2) return null
  return (
    <figure>
      <div ref={ref} style={{ minHeight: props.height ?? 260 }}>{width > 0 && <Inner {...props} width={width} />}</div>
      <figcaption className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-ivory-dim">
        <span className="inline-flex items-center gap-2"><span className="h-0.5 w-5 bg-dew" />{t('chart.mid')}</span>
        <span className="inline-flex items-center gap-2"><span className="h-2.5 w-5 bg-dew/25" />{t('chart.band')}</span>
        {props.showRh !== false && <span className="inline-flex items-center gap-2"><span className="w-5 border-t border-dashed border-ivory/60" />{t('chart.rh')}</span>}
        <span className="inline-flex items-center gap-2"><span className="h-2.5 w-5 bg-[repeating-linear-gradient(45deg,rgb(242_235_221/0.18)_0_2px,transparent_2px_5px)]" />{t('chart.unvalidated')}</span>
        <span>{t('chart.grams')}</span>
      </figcaption>
    </figure>
  )
}
