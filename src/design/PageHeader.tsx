import type { ReactNode } from 'react'

export function PageHeader({ eyebrow, title, children }: { eyebrow: string; title: ReactNode; children?: ReactNode }) {
  return (
    <header className="mb-12 max-w-3xl md:mb-16">
      <p className="eyebrow mb-4">{eyebrow}</p>
      <h1 className="display text-[clamp(2.75rem,10vw,5.5rem)] text-balance">{title}</h1>
      {children}
    </header>
  )
}
