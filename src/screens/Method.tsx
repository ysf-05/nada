import type { ReactNode } from 'react'
import { useI18n } from '../i18n/I18n'
import { PageHeader } from '../design/PageHeader'
import { Badge } from '../design/Badge'
import { METHOD, WIRING } from './methodContent'
import {
  COLLECTION_EFFICIENCY, CROSS_CHECK, ISOTHERM, PLAUSIBILITY_KG_PER_M2_NIGHT, RELEASE_FRACTION, RELEASE_SUN_HOURS,
  SOURCES, TAU_HOURS, TRAY_DEFAULTS, VERDICT_G_PER_G, WHO_GDWQ,
} from '../../model'

function Eq({ children }: { children: ReactNode }) {
  return <p dir="ltr" className="display my-4 text-start text-2xl italic md:text-3xl">{children}</p>
}

export default function Method() {
  const { t, lang, locale } = useI18n()
  const m = METHOD[lang]
  const fill = (s: string, v: Record<string, string | number>) => Object.entries(v).reduce((a, [k, x]) => a.replaceAll(`{${k}}`, String(x)), s)
  const n = (x: number) => x.toLocaleString(locale, { maximumFractionDigits: 3 })

  type Row = { name: ReactNode; low?: number; mid: number; high?: number; basis: ReactNode }
  const src = (s: { label: string; url: string }) => <span className="inline-flex flex-wrap items-center gap-2">{s.label} <Badge kind="source" href={s.url} /></span>
  const assume = <span className="eyebrow text-horizon">{m.assumption}</span>
  const rows: Row[] = [
    { name: 'a', mid: ISOTHERM.a, basis: src(SOURCES.hoogendoorn2023) },
    { name: 'b', mid: ISOTHERM.b, basis: src(SOURCES.hoogendoorn2023) },
    { name: 'Isotherm scale', low: ISOTHERM.scale.low, mid: ISOTHERM.scale.mid, high: ISOTHERM.scale.high, basis: assume },
    { name: 'τ (h)', ...TAU_HOURS, basis: <span className="inline-flex flex-wrap items-center gap-2">{assume} {src(SOURCES.filmsPMC9120194)}</span> },
    { name: 'Release fraction r', ...RELEASE_FRACTION, basis: assume },
    { name: 'Collection efficiency c', ...COLLECTION_EFFICIENCY, basis: assume },
    { name: 'Sun hours to collect', mid: RELEASE_SUN_HOURS, basis: assume },
    { name: 'Verdict Good from (g/g)', mid: VERDICT_G_PER_G.good, basis: assume },
    { name: 'Verdict Fair from (g/g)', mid: VERDICT_G_PER_G.fair, basis: assume },
    { name: 'Plausibility cap (kg/m²/night)', mid: PLAUSIBILITY_KG_PER_M2_NIGHT, basis: src(SOURCES.reviewPMC13521032) },
    { name: 'Dry gel per tray (g)', mid: TRAY_DEFAULTS.dryGelGrams, basis: <span className="eyebrow">{m.config}</span> },
    { name: 'Tray area (m²)', mid: TRAY_DEFAULTS.areaM2, basis: <span className="eyebrow">{m.config}</span> },
    { name: 'Drinking need (L/person/day)', mid: 2, basis: src(WHO_GDWQ) },
  ]

  const H2 = ({ children }: { children: ReactNode }) => <h2 className="display mb-6 mt-20 text-4xl md:text-5xl">{children}</h2>
  const H3 = ({ children }: { children: ReactNode }) => <h3 className="eyebrow mb-1 mt-10">{children}</h3>

  return (
    <article className="max-w-3xl">
      <PageHeader eyebrow={t('method.eyebrow')} title={t('method.title')} />

      <H2>{m.model}</H2>
      <H3>{m.isoTitle}</H3>
      <Eq>u<sub>eq</sub>(RH) = a·RH / (1 − b·RH)</Eq>
      <p className="text-ivory-dim">{m.isoText}</p>
      <p className="mt-3 flex flex-wrap items-center gap-2 text-sm text-ivory-dim">
        {ISOTHERM.anchors.map((p) => `${n(p.u)} g/g @ ${p.rh * 100}% RH`).join(', ')} <Badge kind="source" href={SOURCES.hoogendoorn2023.url} />
      </p>
      <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-ivory-dim">
        {fill(m.crossCheck, { label: CROSS_CHECK.label, u0: CROSS_CHECK.uRange[0], u1: CROSS_CHECK.uRange[1], rh0: CROSS_CHECK.rhRange[0], rh1: CROSS_CHECK.rhRange[1] })}
        <Badge kind="source" href={SOURCES.filmsPMC9120194.url} />
      </p>

      <H3>{m.kinTitle}</H3>
      <Eq>du/dt = (k·u<sub>eq</sub>(RH(t)) − u) / τ</Eq>
      <p className="text-ivory-dim">{m.kinText}</p>

      <H3>{m.trayTitle}</H3>
      <Eq>captured = u · m<sub>gel</sub></Eq>
      <Eq>liquid = captured · r · c</Eq>
      <p className="text-ivory-dim">{m.trayText}</p>

      <H3>{m.timesTitle}</H3>
      <p className="text-ivory-dim">{fill(m.timesText, { h: RELEASE_SUN_HOURS, good: VERDICT_G_PER_G.good, fair: VERDICT_G_PER_G.fair })}</p>
      <H3>{m.capTitle}</H3>
      <p className="flex flex-wrap items-center gap-2 text-ivory-dim">{fill(m.capText, { cap: PLAUSIBILITY_KG_PER_M2_NIGHT })} <Badge kind="source" href={SOURCES.reviewPMC13521032.url} /></p>
      <H3>{m.calTitle}</H3>
      <p className="text-ivory-dim">{m.calText}</p>

      <H2>{m.params}</H2>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-ivory-dim">
            <tr className="border-b border-ivory/20">
              {[m.col.name, m.col.low, m.col.mid, m.col.high].map((h) => <th key={h} className="py-2 pe-4 text-start font-semibold">{h}</th>)}
              <th className="hidden py-2 text-start font-semibold md:table-cell">{m.col.basis}</th>
            </tr>
          </thead>
          <tbody className="tabular">
            {rows.map((r, i) => (
              <tr key={i} className="border-b border-ivory/10 align-top">
                <td className="py-3 pe-4"><span dir="ltr">{r.name}</span><div className="mt-2 text-xs text-ivory-dim md:hidden">{r.basis}</div></td>
                <td className="py-3 pe-4">{r.low !== undefined ? n(r.low) : ''}</td>
                <td className="py-3 pe-4">{n(r.mid)}</td>
                <td className="py-3 pe-4">{r.high !== undefined ? n(r.high) : ''}</td>
                <td className="hidden py-3 md:table-cell">{r.basis}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <H2>{m.limits}</H2>
      <ul className="grid gap-3 text-ivory-dim">
        {m.limitList.map((l) => <li key={l} className="border-s border-ivory/20 ps-4">{l}</li>)}
      </ul>

      <H2>{m.hardware}</H2>
      <p className="text-ivory-dim">{m.hwText}</p>
      <H3>{m.wiring}</H3>
      <pre dir="ltr" className="mt-3 overflow-x-auto rounded-sm border border-ivory/15 bg-navy/60 p-5 text-start text-sm leading-relaxed">{WIRING}</pre>
      <p className="mt-4 text-sm text-ivory-dim">{m.firmware}</p>

      <H2>{m.sources}</H2>
      <ul className="grid gap-2 text-sm">
        {[SOURCES.hoogendoorn2023, SOURCES.filmsPMC9120194, SOURCES.reviewPMC13521032, WHO_GDWQ, { label: 'Open-Meteo weather forecast API', url: 'https://open-meteo.com/' }].map((s) => (
          <li key={s.url}><a className="underline decoration-ivory/40 underline-offset-4 hover:decoration-ivory" href={s.url} target="_blank" rel="noreferrer">{s.label}</a></li>
        ))}
      </ul>
    </article>
  )
}
