import { useI18n } from '../i18n/I18n'

export type Provenance = 'modelled' | 'measured' | 'source' | 'simulated'

const STYLE: Record<Provenance, string> = {
  measured: 'bg-dew text-navy border border-dew',
  modelled: 'border border-dew/70 text-dew',
  source: 'border border-ivory-dim/60 text-ivory',
  simulated: 'border border-dashed border-horizon text-horizon',
}

function Glyph({ kind }: { kind: Provenance }) {
  // Distinct shapes so provenance never relies on colour alone
  switch (kind) {
    case 'measured':
      return <circle cx="4" cy="4" r="3" fill="currentColor" />
    case 'modelled':
      return <circle cx="4" cy="4" r="2.6" fill="none" stroke="currentColor" strokeWidth="1.2" />
    case 'source':
      return <rect x="1.2" y="1.2" width="5.6" height="5.6" fill="none" stroke="currentColor" strokeWidth="1.2" />
    case 'simulated':
      return <path d="M1 5.2 Q2.5 2.6 4 4.2 T7 3" fill="none" stroke="currentColor" strokeWidth="1.2" />
  }
}

export function Badge({ kind, href, note }: { kind: Provenance; href?: string; note?: string }) {
  const { t } = useI18n()
  const label = t(`badge.${kind}`)
  const hint = [t(`badge.${kind}.hint`), note].filter(Boolean).join(' ')
  const cls = `inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-[1px] text-[0.6875rem] font-semibold leading-[1.35rem] ${STYLE[kind]}`
  const body = (
    <>
      <svg width="8" height="8" viewBox="0 0 8 8" aria-hidden="true"><Glyph kind={kind} /></svg>
      {label}
    </>
  )
  return href ? (
    <a className={`${cls} underline-offset-2 hover:underline`} href={href} target="_blank" rel="noreferrer" title={hint}>
      {body}
    </a>
  ) : (
    <span className={cls} title={hint}>{body}</span>
  )
}
