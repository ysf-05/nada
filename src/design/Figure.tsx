import type { ReactNode } from 'react'
import { useI18n } from '../i18n/I18n'
import { Badge, type Provenance } from './Badge'

interface FigureProps {
  label: ReactNode
  /** null renders an empty state, never a made-up number */
  value: number | null
  unit: string
  badge: Provenance
  /** low–high range from the model's parameter bounds */
  range?: [number, number]
  digits?: number
  size?: 'hero' | 'md' | 'sm'
  emptyText?: string
  badgeNote?: string
  badgeHref?: string
  /** water and data quantities take the dew accent */
  water?: boolean
}

const SIZE = {
  hero: 'text-[clamp(4rem,18vw,8.5rem)]',
  md: 'text-[clamp(2.25rem,8vw,3.25rem)]',
  sm: 'text-2xl',
}

/** Every number on screen goes through here, so every number carries a provenance badge. */
export function Figure({ label, value, unit, badge, range, digits = 0, size = 'md', emptyText, badgeNote, badgeHref, water }: FigureProps) {
  const { locale, t } = useI18n()
  const fmt = (n: number) => n.toLocaleString(locale, { maximumFractionDigits: digits, minimumFractionDigits: digits })
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <span className="eyebrow">{label}</span>
        <Badge kind={badge} note={badgeNote} href={badgeHref} />
      </div>
      {value === null ? (
        <p className="text-base text-ivory-dim">{emptyText ?? t('empty.dash')}</p>
      ) : (
        <p className="flex items-baseline gap-2">
          <span className={`display tabular ${water ? 'text-dew' : 'text-ivory'} ${SIZE[size]}`}>
            {fmt(value)}
          </span>
          <span className="text-lg text-ivory-dim">{unit}</span>
        </p>
      )}
      {value !== null && range && (
        <p className="tabular text-sm text-ivory-dim">
          {fmt(range[0])}–{fmt(range[1])} {unit}
        </p>
      )}
    </div>
  )
}
