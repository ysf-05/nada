import { Bar, CartesianGrid, ComposedChart, ErrorBar, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useI18n } from '@/i18n/I18n'
import type { MonthRow } from '@/lib/yieldData'
import { useFmt } from './bits'

/** P50 and P90 per month, with the low–high model range on P50 and an optional rated line. */
export function MonthlyChart({ months, scale = 1, dp = 0, unit, rated, height = 280 }: {
  months: MonthRow[]; scale?: number; dp?: number; unit: string; rated?: number; height?: number
}) {
  const { t, dir, locale } = useI18n()
  const f = useFmt()
  const mName = (m: number) => new Date(Date.UTC(2025, m - 1, 15)).toLocaleDateString(locale, { month: typeof window !== 'undefined' && window.innerWidth < 640 ? 'narrow' : 'short', timeZone: 'UTC' })
  const data = months.map((m) => ({
    m: mName(m.month),
    p50: m.p50.mid * scale,
    p90: m.p90.mid * scale,
    err: [m.p50.mid * scale - m.p50.low * scale, m.p50.high * scale - m.p50.mid * scale] as [number, number],
    row: m,
  }))
  const tick = { fill: 'hsl(38 25% 85% / .65)', fontSize: 11 }
  return (
    <div style={{ height }} dir="ltr" data-testid="chart-monthly">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 14, right: 6, left: -8, bottom: 0 }} barGap={2}>
          <CartesianGrid stroke="hsl(38 40% 90% / .06)" vertical={false} />
          <XAxis dataKey="m" tick={tick} axisLine={false} tickLine={false} reversed={dir === 'rtl'} interval={0} />
          <YAxis tick={tick} axisLine={false} tickLine={false} width={44} orientation={dir === 'rtl' ? 'right' : 'left'} />
          {rated !== undefined && <ReferenceLine ifOverflow="extendDomain" y={rated * scale} stroke="hsl(38 45% 93% / .55)" strokeDasharray="4 4" label={{ value: t('check.rated'), position: 'insideTopRight', fill: 'hsl(38 45% 93% / .7)', fontSize: 11 }} />}
          <Tooltip
            cursor={{ fill: 'hsl(38 45% 93% / .05)' }}
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null
              const p = payload[0].payload as (typeof data)[number]
              return (
                <div className="veil num space-y-1 rounded-xl px-3 py-2 text-xs" dir={dir}>
                  <div className="font-semibold">{new Date(2024,p.row.month-1,15).toLocaleDateString(locale,{month:'long'})}</div>
                  <div className="flex justify-between gap-4"><span className="opacity-70">{t('check.p50')}</span><span>{f.n(p.p50, dp)} {unit}</span></div>
                  <div className="flex justify-between gap-4"><span className="opacity-70">{t('chart.band')}</span><span>{f.n(p.row.p50.low * scale, dp)}–{f.n(p.row.p50.high * scale, dp)}</span></div>
                  <div className="flex justify-between gap-4"><span className="opacity-70">{t('check.p90')}</span><span>{f.n(p.p90, dp)} {unit}</span></div>
                  <div className="pt-1 opacity-60">{t('badge.modelled')} · ERA5</div>
                </div>
              )
            }}
          />
          <Bar dataKey="p50" fill="hsl(36 90% 72% / .85)" radius={[4, 4, 0, 0]} isAnimationActive={false}>
            <ErrorBar dataKey="err" width={4} stroke="hsl(38 45% 93% / .55)" strokeWidth={1} />
          </Bar>
          <Bar dataKey="p90" fill="hsl(178 45% 62% / .75)" radius={[4, 4, 0, 0]} isAnimationActive={false} />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  )
}
