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
  primary: 'action disabled:opacity-40',
  ghost: 'minor border border-white/20 rounded-full px-4 py-2 hover:bg-white/10',
  input: 'num w-full min-w-0',
}
