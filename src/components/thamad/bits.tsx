import type { ReactNode } from 'react'
import { useI18n } from '@/i18n/I18n'
export function Panel({
  children,
  className = '',
  ...props
}: {
  children: ReactNode
  className?: string
  'data-testid'?: string
}) {
  return (
    <section {...props} className={'surface ' + className}>
      {children}
    </section>
  )
}
export function useFmt() {
  const { locale } = useI18n()
  return {
    n: (v: number, dp = 0) =>
      v.toLocaleString(locale, { minimumFractionDigits: dp, maximumFractionDigits: dp }),
  }
}
export const btn = {
  primary:
    'inline-flex items-center justify-center gap-2 rounded-full bg-[hsl(28_88%_66%)] px-5 py-2.5 text-sm font-semibold text-[hsl(232_45%_10%)] transition-transform hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-40 disabled:hover:translate-y-0',
  ghost:
    'inline-flex items-center justify-center gap-2 rounded-full border border-[hsl(38_40%_90%/.2)] bg-[hsl(38_40%_90%/.04)] px-4 py-2 text-sm font-medium text-[hsl(38_45%_93%)] transition-colors hover:bg-[hsl(38_40%_90%/.1)] disabled:opacity-40',
  input:
    'num w-full rounded-xl border border-[hsl(38_40%_90%/.18)] bg-[hsl(232_40%_8%/.5)] px-3 py-2 text-sm text-[hsl(38_45%_93%)] outline-none focus:border-[hsl(28_88%_66%/.7)]',
}
