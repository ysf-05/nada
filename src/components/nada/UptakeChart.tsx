import { useMemo } from 'react'
import { Area, CartesianGrid, ComposedChart, Line, ReferenceArea, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { NightForecast } from '@/model'
import { useI18n } from '@/i18n/I18n'
import { useFmt } from './bits'

export function UptakeChart({ night, height = 300 }: { night: NightForecast; height?: number }) {
  const { t, dir } = useI18n()
  const f = useFmt()
  const data = useMemo(
    () => night.points.map((p) => ({ x: +p.time, band: [p.low, p.high] as [number, number], mid: p.mid, rh: p.rh, ex: p.extrapolated, filled: p.rhFilled })),
    [night],
  )
  const tick = { fill: 'hsl(38 25% 85% / .6)', fontSize: 11 }
  return (
    <div style={{ height }} dir="ltr" data-testid="chart-uptake" aria-label={t('chart.summary', { from: f.time(night.uncover), to: f.time(night.close), g: f.n(night.grams.mid) })}>
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 10, right: 6, left: -12, bottom: 0 }}>
          <defs>
            <linearGradient id="bandG" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="hsl(28 88% 66%)" stopOpacity={0.45} />
              <stop offset="1" stopColor="hsl(28 88% 66%)" stopOpacity={0.05} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="hsl(38 40% 90% / .06)" vertical={false} />
          <ReferenceArea x1={+night.uncover} x2={+night.close} yAxisId="g" fill="hsl(178 45% 62% / .09)" stroke="hsl(178 45% 62% / .35)" strokeDasharray="3 4" />
          <XAxis dataKey="x" type="number" domain={['dataMin', 'dataMax']} scale="time" tickFormatter={(v: number) => f.time(new Date(v))} tick={tick} axisLine={false} tickLine={false} minTickGap={36} reversed={dir === 'rtl'} />
          <YAxis yAxisId="g" tick={tick} axisLine={false} tickLine={false} width={44} orientation={dir === 'rtl' ? 'right' : 'left'} />
          <YAxis yAxisId="rh" domain={[0, 100]} tick={tick} axisLine={false} tickLine={false} width={34} orientation={dir === 'rtl' ? 'left' : 'right'} unit="%" />
          <Tooltip
            cursor={{ stroke: 'hsl(38 45% 93% / .3)' }}
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null
              const p = payload[0].payload as (typeof data)[number]
              return (
                <div className="veil rounded-xl px-3 py-2 text-xs num space-y-1" dir={dir}>
                  <div className="font-semibold">{f.time(new Date(p.x))}</div>
                  <div className="flex justify-between gap-4"><span className="opacity-70">{t('chart.mid')}</span><span>{f.n(p.mid, 1)} {t('unit.g')}</span></div>
                  <div className="flex justify-between gap-4"><span className="opacity-70">{t('chart.band')}</span><span>{f.n(p.band[0], 1)}–{f.n(p.band[1], 1)}</span></div>
                  <div className="flex justify-between gap-4"><span className="opacity-70">{t('chart.rh')}</span><span>{f.n(p.rh)}{p.filled ? '*' : ''}</span></div>
                  {p.ex && <div className="text-[hsl(36_85%_70%)] max-w-[200px]">{t('chart.unvalidated')}</div>}
                  <div className="pt-1 opacity-60">{t('badge.modelled')} · Open-Meteo</div>
                </div>
              )
            }}
          />
          <Area yAxisId="g" dataKey="band" stroke="none" fill="url(#bandG)" isAnimationActive animationDuration={1400} />
          <Line yAxisId="rh" dataKey="rh" stroke="hsl(178 45% 66%)" strokeWidth={1.4} strokeDasharray="2 4" dot={false} />
          <Line yAxisId="g" dataKey="mid" stroke="hsl(36 90% 74%)" strokeWidth={2.4} dot={false} animationDuration={1600} />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  )
}

export function ChartLegend() {
  const { t } = useI18n()
  return (
    <div className="flex flex-wrap gap-x-5 gap-y-2 text-[11px] text-[hsl(38_25%_82%/.75)]">
      <span className="flex items-center gap-2"><span className="h-0.5 w-5 bg-[hsl(36_90%_74%)]" />{t('chart.mid')}</span>
      <span className="flex items-center gap-2"><span className="h-2.5 w-5 rounded-sm bg-[hsl(28_88%_66%/.35)]" />{t('chart.band')}</span>
      <span className="flex items-center gap-2"><span className="h-0 w-5 border-t border-dashed border-[hsl(178_45%_66%)]" />{t('chart.rh')}</span>
      <span className="flex items-center gap-2"><span className="h-2.5 w-5 rounded-sm border border-dashed border-[hsl(178_45%_62%/.5)] bg-[hsl(178_45%_62%/.1)]" />{t('chart.uncover')}</span>
    </div>
  )
}
