import type { ReactNode } from 'react'
import { motion } from 'framer-motion'
import { AlertTriangle, RotateCw } from 'lucide-react'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useI18n } from '@/i18n/I18n'
import { TIMEZONE } from '@/lib/sites'
import { useSky, type Phase } from '@/components/sky/Sky'
import { cn } from '@/lib/utils'

export type Prov = 'modelled' | 'measured' | 'source' | 'simulated'

const PHASE_PROV: Record<
  Phase,
  {
    modelled: { badge: string; dot: string }
    simulated: { badge: string; dot: string }
  }
> = {
  sunset: {
    modelled: {
      badge: 'text-[hsl(36_92%_82%)] border-[hsl(36_88%_70%/.46)]',
      dot: 'bg-[hsl(36_92%_66%)]',
    },
    simulated: {
      badge: 'text-[hsl(276_76%_84%)] border-[hsl(276_68%_76%/.48)]',
      dot: 'bg-[hsl(276_74%_74%)]',
    },
  },
  night: {
    modelled: {
      badge: 'text-[hsl(40_86%_82%)] border-[hsl(38_82%_70%/.46)]',
      dot: 'bg-[hsl(38_88%_68%)]',
    },
    simulated: {
      badge: 'text-[hsl(252_82%_85%)] border-[hsl(252_72%_76%/.48)]',
      dot: 'bg-[hsl(252_78%_76%)]',
    },
  },
  sunrise: {
    modelled: {
      badge: 'text-[hsl(34_90%_82%)] border-[hsl(34_84%_70%/.46)]',
      dot: 'bg-[hsl(34_90%_68%)]',
    },
    simulated: {
      badge: 'text-[hsl(216_84%_84%)] border-[hsl(216_74%_74%/.48)]',
      dot: 'bg-[hsl(216_82%_74%)]',
    },
  },
  day: {
    modelled: {
      badge: 'text-[hsl(42_94%_82%)] border-[hsl(42_88%_68%/.48)]',
      dot: 'bg-[hsl(42_94%_66%)]',
    },
    simulated: {
      badge: 'text-[hsl(198_88%_82%)] border-[hsl(198_78%_70%/.48)]',
      dot: 'bg-[hsl(198_84%_68%)]',
    },
  },
}

const STATIC_PROV: Record<'measured' | 'source', { badge: string; dot: string }> = {
  measured: {
    badge: 'text-[hsl(166_68%_80%)] border-[hsl(166_58%_65%/.48)]',
    dot: 'bg-[hsl(166_60%_62%)]',
  },
  source: {
    badge: 'text-[hsl(214_65%_88%)] border-[hsl(214_50%_78%/.42)]',
    dot: 'bg-[hsl(214_58%_78%)]',
  },
}

export function Badge({ kind, className }: { kind: Prov; className?: string }) {
  const { t } = useI18n()
  const { phase } = useSky()
  const palette =
    kind === 'modelled' || kind === 'simulated'
      ? PHASE_PROV[phase][kind]
      : STATIC_PROV[kind]
  const styleClass = cn(
    'bg-[hsl(232_42%_9%/.62)] backdrop-blur-sm transition-colors duration-[1500ms]',
    kind === 'simulated' && 'border-dashed',
    palette.badge,
  )
  const dotClass = cn('transition-colors duration-[1500ms]', palette.dot)
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span
          data-testid={`badge-${kind}`}
          className={cn('inline-flex items-center gap-1.5 rounded-full border px-2 py-[1px] text-[10px] font-semibold uppercase tracking-[0.14em] whitespace-nowrap cursor-help align-middle', styleClass, className)}
        >
          <span className={cn('h-1.5 w-1.5 rounded-full', dotClass)} />
          {t(`badge.${kind}` as 'badge.modelled')}
        </span>
      </TooltipTrigger>
      <TooltipContent className="max-w-[240px] text-xs">{t(`badge.${kind}.hint` as 'badge.modelled.hint')}</TooltipContent>
    </Tooltip>
  )
}

export function useFmt() {
  const { locale } = useI18n()
  return {
    time: (d: Date | null | undefined) => (d ? d.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit', timeZone: TIMEZONE, hour12: false }) : '—'),
    day: (d: Date) => d.toLocaleDateString(locale, { weekday: 'short', day: 'numeric', month: 'short', timeZone: TIMEZONE }),
    n: (v: number, dp = 0) => (Number.isFinite(v) ? v.toLocaleString(locale, { minimumFractionDigits: dp, maximumFractionDigits: dp }) : '—'),
  }
}

export function PageHead({ eyebrow, title, children }: { eyebrow: string; title: string; children?: ReactNode }) {
  return (
    <motion.header initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: [0.2, 0.7, 0.2, 1] }} className="text-sky mb-5 md:mb-7">
      <div className="eyebrow mb-3">{eyebrow}</div>
      <h1 className="font-display text-balance text-4xl md:text-[3.35rem] font-medium leading-[1.08] text-[hsl(38_55%_97%)]">{title}</h1>
      {children && <div className="mt-4 max-w-xl text-sm font-medium text-[hsl(38_40%_93%/.92)]">{children}</div>}
    </motion.header>
  )
}

export function Panel({ children, className, delay = 0, ...rest }: { children: ReactNode; className?: string; delay?: number; 'data-testid'?: string }) {
  return (
    <motion.section
      {...rest}
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay, ease: [0.2, 0.7, 0.2, 1] }}
      className={cn('veil min-w-0 rounded-[20px] p-4 sm:p-5 lg:p-6', className)}
    >
      {children}
    </motion.section>
  )
}

export function Flag({ children }: { children: ReactNode }) {
  return (
    <div className="flex gap-2.5 rounded-xl border border-[hsl(36_82%_68%/.38)] bg-[hsl(232_42%_9%/.62)] backdrop-blur-md px-3.5 py-2.5 text-xs font-medium leading-relaxed text-[hsl(38_55%_94%)] shadow-[0_8px_24px_-12px_rgba(4,6,16,0.65)]" data-testid="flag">
      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[hsl(36_88%_72%)]" />
      <span>{children}</span>
    </div>
  )
}

export function Skel({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-xl bg-[hsl(38_40%_90%/.08)]', className)} />
}

export function ErrorBox({ text, retry, label }: { text: string; retry?: () => void; label?: string }) {
  return (
    <div className="flex flex-col items-start gap-3 rounded-2xl border border-[hsl(6_60%_60%/.3)] bg-[hsl(6_60%_40%/.1)] p-5 text-sm">
      <span>{text}</span>
      {retry && (
        <button onClick={retry} data-testid="button-retry" className="inline-flex items-center gap-2 rounded-full bg-[hsl(38_45%_93%)] px-4 py-1.5 text-xs font-semibold text-[hsl(232_45%_10%)]">
          <RotateCw className="h-3.5 w-3.5" /> {label}
        </button>
      )}
    </div>
  )
}

export function Stat({ label, value, unit, prov, sub, testId }: { label: string; value: string; unit?: string; prov: Prov; sub?: ReactNode; testId?: string }) {
  return (
    <div className="min-w-0">
      <div className="mb-2 flex flex-wrap items-center gap-2 text-xs font-medium text-[hsl(38_42%_94%/.92)]">
        <span>{label}</span>
        <Badge kind={prov} />
      </div>
      <div className="num font-display text-3xl md:text-4xl font-medium text-[hsl(38_55%_97%)]" data-testid={testId}>
        {value}
        {unit && <span className="ms-1 text-base text-[hsl(38_40%_92%/.88)] font-sans">{unit}</span>}
      </div>
      {sub && <div className="num mt-1 text-xs font-medium text-[hsl(38_38%_92%/.85)]">{sub}</div>}
    </div>
  )
}

export const btn = {
  primary: 'inline-flex items-center justify-center gap-2 rounded-full bg-[hsl(28_88%_66%)] px-5 py-2.5 text-sm font-semibold text-[hsl(232_45%_10%)] transition-transform hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-40 disabled:hover:translate-y-0',
  ghost: 'inline-flex items-center justify-center gap-2 rounded-full border border-[hsl(38_40%_90%/.2)] bg-[hsl(38_40%_90%/.04)] px-4 py-2 text-sm font-medium text-[hsl(38_45%_93%)] transition-colors hover:bg-[hsl(38_40%_90%/.1)] disabled:opacity-40',
  input: 'num w-full rounded-xl border border-[hsl(38_40%_90%/.18)] bg-[hsl(232_40%_8%/.5)] px-3 py-2 text-sm text-[hsl(38_45%_93%)] outline-none focus:border-[hsl(28_88%_66%/.7)]',
}
