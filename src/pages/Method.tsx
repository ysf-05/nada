import type { ReactNode } from 'react'
import { ExternalLink } from 'lucide-react'
import { useI18n } from '@/i18n/I18n'
import { METHOD } from '@/lib/methodContent'
import { OPEN_METEO_URL } from '@/lib/weather'
import {
  COLLECTION_EFFICIENCY, CROSS_CHECK, ISOTHERM, PLAUSIBILITY_KG_PER_M2_NIGHT, RELEASE_FRACTION, RELEASE_SUN_HOURS, SOURCES, TAU_HOURS, TRAY_DEFAULTS, VERDICT_G_PER_G, WHO_GDWQ, AWG_COIL_C, AWG_GEN_M1, AWG_SOURCE, CONDENSATE_SOURCE, SPLIT_UNIT_SOURCE, AWG_MAX_SOURCE, COIL_OFF_C, COOLING_ON_C, AIR_DENSITY_KG_M3, DEW_SOURCE, DESAL_SWRO, GROUNDWATER_SOURCE, AWG_RUN_KW,
} from '@/model'
import { VERDICT_SHARE } from '@/lib/yieldData'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { Badge, PageHead, Panel, useFmt } from '@/components/thamad/bits'

function Eq({ children }: { children: ReactNode }) {
  return (
    <div
      dir="ltr"
      className="my-4 flex items-center justify-center overflow-x-auto rounded-xl border border-[hsl(38_40%_90%/.12)] bg-[hsl(232_40%_8%/.55)] px-5 py-4 font-display text-[1.45rem] md:text-[1.7rem] text-[hsl(36_82%_82%)]"
    >
      <div className="inline-flex items-center gap-2 whitespace-nowrap">{children}</div>
    </div>
  )
}

function Frac({ num, den }: { num: ReactNode; den: ReactNode }) {
  return (
    <span className="inline-flex flex-col items-center justify-center align-middle leading-tight mx-0.5">
      <span className="border-b border-[hsl(36_70%_78%/.6)] px-2 pb-0.5">{num}</span>
      <span className="px-2 pt-0.5">{den}</span>
    </span>
  )
}

function HardwareDiagram() {
  const wires = [
    { label: 'red', to: 'E+', dot: 'bg-[#e06c65]' },
    { label: 'black', to: 'E−', dot: 'bg-[#6b7280]' },
    { label: 'white', to: 'A−', dot: 'bg-[#e5e7eb]' },
    { label: 'green', to: 'A+', dot: 'bg-[#5ec29b]' },
  ]
  const hxPins = [
    { from: 'VCC', to: '3V3', tone: 'text-[hsl(36_85%_76%)]' },
    { from: 'GND', to: 'GND', tone: 'text-[hsl(220_16%_72%)]' },
    { from: 'DT', to: 'GPIO 16', tone: 'text-[hsl(178_58%_74%)]' },
    { from: 'SCK', to: 'GPIO 4', tone: 'text-[hsl(178_58%_74%)]' },
  ]
  const shtPins = [
    { from: 'VIN', to: '3V3', tone: 'text-[hsl(36_85%_76%)]' },
    { from: 'GND', to: 'GND', tone: 'text-[hsl(220_16%_72%)]' },
    { from: 'SDA', to: 'GPIO 21', tone: 'text-[hsl(178_58%_74%)]' },
    { from: 'SCL', to: 'GPIO 22', tone: 'text-[hsl(178_58%_74%)]' },
  ]

  return (
    <div dir="ltr" className="rounded-2xl border border-[hsl(38_40%_90%/.12)] bg-[hsl(232_42%_7%/.58)] p-4 md:p-6">
      <div className="grid gap-4 md:grid-cols-[1fr_auto_1.15fr_auto_1fr] md:items-center">
        {/* Column 1: Sensors */}
        <div className="space-y-3">
          <div className="rounded-xl border border-[hsl(38_40%_90%/.14)] bg-[hsl(232_36%_12%/.75)] p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold tracking-wide text-[hsl(38_50%_94%)]">5 kg Load Cell</span>
              <span className="rounded-full bg-[hsl(36_80%_66%/.15)] px-2 py-0.5 text-[10px] font-medium text-[hsl(36_85%_78%)]">Mass</span>
            </div>
            <div className="mt-2.5 space-y-1.5 font-mono text-[11px]">
              {wires.map((w) => (
                <div key={w.label} className="flex items-center justify-between gap-2 text-[hsl(38_35%_86%/.85)]">
                  <span className="inline-flex items-center gap-1.5">
                    <span className={`h-2 w-2 rounded-full ${w.dot}`} />
                    {w.label}
                  </span>
                  <span className="h-px flex-1 bg-[hsl(38_40%_90%/.14)]" />
                  <span className="text-[hsl(36_80%_80%)]">{w.to}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-[hsl(178_45%_65%/.24)] bg-[hsl(232_36%_12%/.75)] p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold tracking-wide text-[hsl(38_50%_94%)]">SHT31 Sensor</span>
              <span className="rounded-full bg-[hsl(178_55%_60%/.15)] px-2 py-0.5 text-[10px] font-medium text-[hsl(178_65%_78%)]">I²C · RH/T</span>
            </div>
            <div className="mt-2.5 space-y-1.5 font-mono text-[11px]">
              {shtPins.map((p) => (
                <div key={p.from} className="flex items-center justify-between gap-2 text-[hsl(38_35%_86%/.85)]">
                  <span>{p.from}</span>
                  <span className="h-px flex-1 bg-[hsl(178_45%_70%/.18)]" />
                  <span className={p.tone}>{p.to}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Connector 1 */}
        <div className="hidden md:flex flex-col items-center justify-center gap-1 text-[hsl(38_40%_85%/.35)]">
          <div className="h-px w-7 bg-gradient-to-r from-[hsl(36_75%_70%/.3)] to-[hsl(36_75%_70%/.7)]" />
          <span className="font-mono text-[9px] uppercase tracking-widest">4-wire</span>
        </div>

        {/* Column 2: HX711 Amplifier */}
        <div className="rounded-xl border border-[hsl(36_65%_70%/.25)] bg-[hsl(232_36%_12%/.82)] p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wide text-[hsl(38_50%_95%)]">HX711 Amp</span>
            <span className="rounded-full bg-[hsl(36_80%_66%/.15)] px-2 py-0.5 text-[10px] font-medium text-[hsl(36_85%_78%)]">24-bit ADC</span>
          </div>
          <p className="mt-1 text-[11px] text-[hsl(38_30%_84%/.7)]">Bridge excitation &amp; digital readout</p>
          <div className="mt-3 space-y-1.5 font-mono text-[11px]">
            {hxPins.map((p) => (
              <div key={p.from} className="flex items-center justify-between gap-2 text-[hsl(38_35%_86%/.85)]">
                <span>{p.from}</span>
                <span className="h-px flex-1 bg-[hsl(38_40%_90%/.14)]" />
                <span className={p.tone}>{p.to}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Connector 2 */}
        <div className="hidden md:flex flex-col items-center justify-center gap-1 text-[hsl(178_50%_75%/.45)]">
          <div className="h-px w-7 bg-gradient-to-r from-[hsl(178_55%_65%/.3)] to-[hsl(178_55%_65%/.8)]" />
          <span className="font-mono text-[9px] uppercase tracking-widest">GPIO</span>
        </div>

        {/* Column 3: ESP32 + USB Power */}
        <div className="space-y-3">
          <div className="rounded-xl border border-[hsl(178_55%_68%/.32)] bg-gradient-to-b from-[hsl(232_38%_14%/.9)] to-[hsl(232_42%_10%/.9)] p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold tracking-wide text-[hsl(38_55%_96%)]">ESP32 MCU</span>
              <span className="h-2 w-2 rounded-full bg-[hsl(172_65%_66%)] shadow-[0_0_8px_hsl(172_65%_66%)]" />
            </div>
            <div className="mt-2.5 grid grid-cols-2 gap-1.5 font-mono text-[10px] text-[hsl(38_35%_88%/.82)]">
              <span className="rounded bg-[hsl(38_40%_90%/.06)] px-2 py-1">3V3 / GND</span>
              <span className="rounded bg-[hsl(178_50%_60%/.1)] px-2 py-1 text-[hsl(178_60%_78%)]">GPIO 4, 16</span>
              <span className="rounded bg-[hsl(178_50%_60%/.1)] px-2 py-1 text-[hsl(178_60%_78%)]">GPIO 21, 22</span>
              <span className="rounded bg-[hsl(36_75%_65%/.12)] px-2 py-1 text-[hsl(36_85%_78%)]">Wi-Fi · 5m</span>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-[hsl(38_40%_90%/.12)] bg-[hsl(232_36%_11%/.7)] px-3.5 py-2.5">
            <span className="text-xs font-medium text-[hsl(38_45%_92%)]">USB Power Bank</span>
            <span className="font-mono text-[11px] text-[hsl(36_85%_76%)]">5V → USB</span>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function Method() {
  const { t, lang } = useI18n()
  const m = METHOD[lang]
  const f = useFmt()
  const rows: { name: string; low: string; mid: string; high: string; basis: string; prov: 'source' | 'modelled' }[] = [
    { name: 'a, b (isotherm)', low: '', mid: `${ISOTHERM.a}, ${ISOTHERM.b}`, high: '', basis: 'Hoogendoorn 2023', prov: 'source' },
    { name: 'Isotherm scale', low: `${ISOTHERM.scale.low}×`, mid: `${ISOTHERM.scale.mid}×`, high: `${ISOTHERM.scale.high}×`, basis: m.assumption, prov: 'modelled' },
    { name: 'τ (h)', low: `${TAU_HOURS.low}`, mid: `${TAU_HOURS.mid}`, high: `${TAU_HOURS.high}`, basis: m.assumption, prov: 'modelled' },
    { name: 'Release r', low: `${RELEASE_FRACTION.low}`, mid: `${RELEASE_FRACTION.mid}`, high: `${RELEASE_FRACTION.high}`, basis: m.assumption, prov: 'modelled' },
    { name: 'Collection c', low: `${COLLECTION_EFFICIENCY.low}`, mid: `${COLLECTION_EFFICIENCY.mid}`, high: `${COLLECTION_EFFICIENCY.high}`, basis: m.assumption, prov: 'modelled' },
    { name: 'Plausibility (kg/m²)', low: '', mid: `${PLAUSIBILITY_KG_PER_M2_NIGHT}`, high: '', basis: 'PMC13521032', prov: 'source' },
    { name: 'Dry gel (g)', low: '', mid: `${TRAY_DEFAULTS.dryGelGrams}`, high: '', basis: m.config, prov: 'modelled' },
    { name: 'Tray area (m²)', low: '', mid: `${TRAY_DEFAULTS.areaM2}`, high: '', basis: m.config, prov: 'modelled' },
    { name: `${AWG_GEN_M1.name} rated (L/day @ ${AWG_GEN_M1.ratedTempC} °C, ${AWG_GEN_M1.ratedRh}% RH)`, low: '', mid: `${AWG_GEN_M1.ratedLPerDay}`, high: '', basis: AWG_SOURCE.label, prov: 'source' },
    { name: `AWG operating range`, low: '', mid: `${AWG_GEN_M1.minTempC}–${AWG_GEN_M1.maxTempC} °C, RH ≥ ${AWG_GEN_M1.minRh}%`, high: '', basis: AWG_SOURCE.label, prov: 'source' },
    { name: 'AWG coil temperature (°C)', low: `${AWG_COIL_C.low}`, mid: `${AWG_COIL_C.mid}`, high: `${AWG_COIL_C.high}`, basis: m.assumption, prov: 'modelled' },
    { name: 'AC air off the coil (°C)', low: `${COIL_OFF_C.low}`, mid: `${COIL_OFF_C.mid}`, high: `${COIL_OFF_C.high}`, basis: `mid: ${CONDENSATE_SOURCE.label}; low/high: ${m.assumption}`, prov: 'modelled' },
    { name: 'AC cooling when outdoors ≥ (°C)', low: '', mid: `${COOLING_ON_C}`, high: '', basis: m.assumption, prov: 'modelled' },
    { name: 'Machine power while running (kW)', low: '', mid: `${AWG_RUN_KW.toFixed(1)}`, high: '', basis: `${AWG_GEN_M1.whPerLRated} Wh/L × ${AWG_GEN_M1.ratedLPerDay} L/day ÷ 24 h; ${m.assumption}`, prov: 'modelled' },
    { name: 'Seawater desalination (kWh/m³)', low: '', mid: `< ${DESAL_SWRO.kwhPerM3}`, high: '', basis: DESAL_SWRO.label, prov: 'source' },
    { name: 'Air density (kg/m³)', low: '', mid: `${AIR_DENSITY_KG_M3}`, high: '', basis: CONDENSATE_SOURCE.label, prov: 'source' },
  ]
  const sources = [...Object.values(SOURCES), WHO_GDWQ, AWG_SOURCE, AWG_MAX_SOURCE, CONDENSATE_SOURCE, SPLIT_UNIT_SOURCE, DESAL_SWRO, GROUNDWATER_SOURCE, DEW_SOURCE, { label: 'Open-Meteo weather forecast API', url: OPEN_METEO_URL }, { label: 'ERA5 hourly reanalysis (Copernicus C3S), via the Open-Meteo historical weather API', url: 'https://open-meteo.com/en/docs/historical-weather-api' }]
  return (
    <div className="mx-auto max-w-4xl">
      <PageHead eyebrow={t('method.eyebrow')} title={t('method.title')} />
      <Panel>
        <Accordion type="multiple" defaultValue={['yield']} className="w-full">
          <AccordionItem value="yield" className="border-[hsl(38_40%_90%/.1)]">
            <AccordionTrigger className="font-display text-2xl hover:no-underline" data-testid="accordion-yield">{m.yieldTitle}</AccordionTrigger>
            <AccordionContent className="space-y-5 text-sm leading-relaxed opacity-90">
              {m.yieldItems.map((it) => (
                <div key={it.title}><h3 className="font-semibold">{it.title}</h3><p className="mt-1.5 text-sm opacity-80">{it.text.replace('{works}', `${VERDICT_SHARE.works * 100}`).replace('{part}', `${VERDICT_SHARE.part * 100}`)}</p></div>
              ))}
              <div data-testid="method-dew"><h3 className="font-semibold">{t('method.dewTitle')}</h3><p className="mt-1.5 flex flex-wrap items-center gap-2 text-sm opacity-80">{t('method.dewText')} <a href={DEW_SOURCE.url} target="_blank" rel="noreferrer" className="underline decoration-dotted">{DEW_SOURCE.label}</a><Badge kind="source" /></p></div>
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="model" className="border-[hsl(38_40%_90%/.1)]">
            <AccordionTrigger className="font-display text-2xl hover:no-underline" data-testid="accordion-model">{m.model}</AccordionTrigger>
            <AccordionContent className="space-y-6 text-sm leading-relaxed opacity-90">
              <div>
                <h3 className="font-semibold">{m.isoTitle}</h3>
                <Eq>
                  <span><i className="italic">u</i><sub className="not-italic text-[0.62em] ms-0.5">eq</sub>(<span className="not-italic text-[0.86em]">RH</span>)</span>
                  <span>=</span>
                  <Frac
                    num={<span><i className="italic">a</i> · <span className="not-italic text-[0.86em]">RH</span></span>}
                    den={<span>1 − <i className="italic">b</i> · <span className="not-italic text-[0.86em]">RH</span></span>}
                  />
                </Eq>
                <p className="text-sm opacity-80">{m.isoText}</p>
                <p className="mt-2.5 flex flex-wrap items-center gap-2 text-sm opacity-75">
                  {m.crossCheck.replace('{label}', CROSS_CHECK.label).replace('{u0}', `${CROSS_CHECK.uRange[0]}`).replace('{u1}', `${CROSS_CHECK.uRange[1]}`).replace('{rh0}', `${CROSS_CHECK.rhRange[0]}`).replace('{rh1}', `${CROSS_CHECK.rhRange[1]}`)}
                  <Badge kind="source" />
                </p>
              </div>
              <div>
                <h3 className="font-semibold">{m.kinTitle}</h3>
                <Eq>
                  <Frac num={<span>d<i className="italic">u</i></span>} den={<span>d<i className="italic">t</i></span>} />
                  <span>=</span>
                  <Frac
                    num={<span><i className="italic">k</i> · <i className="italic">u</i><sub className="not-italic text-[0.62em] ms-0.5">eq</sub>(<span className="not-italic text-[0.86em]">RH</span>) − <i className="italic">u</i></span>}
                    den={<i className="italic">τ</i>}
                  />
                </Eq>
                <p className="text-sm opacity-80">{m.kinText}</p>
              </div>
              <div>
                <h3 className="font-semibold">{m.trayTitle}</h3>
                <Eq>
                  <i className="italic">L</i>
                  <span>=</span>
                  <i className="italic">u</i>
                  <span>·</span>
                  <span><i className="italic">m</i><sub className="not-italic text-[0.62em] ms-0.5">gel</sub></span>
                  <span>·</span>
                  <i className="italic">r</i>
                  <span>·</span>
                  <i className="italic">c</i>
                </Eq>
                <p className="text-sm opacity-80">{m.trayText}</p>
              </div>
              <div><h3 className="font-semibold">{m.timesTitle}</h3><p className="mt-1.5 text-sm opacity-80">{m.timesText.replace('{h}', `${RELEASE_SUN_HOURS}`).replace('{good}', `${VERDICT_G_PER_G.good}`).replace('{fair}', `${VERDICT_G_PER_G.fair}`)}</p></div>
              <div><h3 className="font-semibold">{m.capTitle}</h3><p className="mt-1.5 text-sm opacity-80">{m.capText.replace('{cap}', `${PLAUSIBILITY_KG_PER_M2_NIGHT}`)}</p></div>
              <div><h3 className="font-semibold">{m.calTitle}</h3><p className="mt-1.5 text-sm opacity-80">{m.calText}</p></div>
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="params" className="border-[hsl(38_40%_90%/.1)]">
            <AccordionTrigger className="font-display text-2xl hover:no-underline" data-testid="accordion-params">{m.params}</AccordionTrigger>
            <AccordionContent className="overflow-x-auto">
              <table className="num w-full min-w-[520px] text-sm">
                <thead><tr className="text-[11px] opacity-60">{[m.col.name, m.col.low, m.col.mid, m.col.high, m.col.basis].map((h) => <th key={h} className="pb-2 text-start font-medium">{h}</th>)}</tr></thead>
                <tbody>{rows.map((r) => (
                  <tr key={r.name} className="border-t border-[hsl(38_40%_90%/.08)]">
                    <td className="py-2" dir="ltr">{r.name}</td><td className="py-2 opacity-70">{r.low || '—'}</td><td className="py-2">{r.mid}</td><td className="py-2 opacity-70">{r.high || '—'}</td>
                    <td className="py-2"><span className="flex items-center gap-2 text-xs opacity-80">{r.basis} <Badge kind={r.prov} /></span></td>
                  </tr>
                ))}</tbody>
              </table>
              <p className="mt-3 text-xs opacity-55">{f.n(ISOTHERM.anchors[0].u, 2)} g/g @ 30% · {f.n(ISOTHERM.anchors[1].u, 2)} g/g @ 70%</p>
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="limits" className="border-[hsl(38_40%_90%/.1)]">
            <AccordionTrigger className="font-display text-2xl hover:no-underline" data-testid="accordion-limits">{m.limits}</AccordionTrigger>
            <AccordionContent>
              <ol className="space-y-3 text-sm">{m.limitList.map((l, i) => <li key={i} className="flex gap-3"><span className="num font-display text-lg text-[hsl(36_85%_72%)]">{i + 1}</span><span className="opacity-80">{l}</span></li>)}</ol>
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="hw" className="border-[hsl(38_40%_90%/.1)]">
            <AccordionTrigger className="font-display text-2xl hover:no-underline" data-testid="accordion-hardware">{m.hardware}</AccordionTrigger>
            <AccordionContent className="space-y-4 text-sm">
              <p className="text-sm opacity-80">{m.hwText}</p>
              <div className="eyebrow">{m.wiring}</div>
              <HardwareDiagram />
              <p className="text-sm opacity-70">{m.firmware}</p>
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="sources" className="border-none">
            <AccordionTrigger className="font-display text-2xl hover:no-underline" data-testid="accordion-sources">{m.sources}</AccordionTrigger>
            <AccordionContent>
              <ul className="space-y-2 text-sm">{sources.map((s) => (
                <li key={s.url}><a href={s.url} target="_blank" rel="noreferrer" className="group flex items-start gap-2 opacity-85 hover:opacity-100" data-testid="link-source">
                  <ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[hsl(36_85%_72%)]" /><span className="group-hover:underline">{s.label}</span></a></li>
              ))}</ul>
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </Panel>
    </div>
  )
}
