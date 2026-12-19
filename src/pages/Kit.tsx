import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { Droplet, Sprout, SlidersHorizontal } from 'lucide-react'
import { useI18n } from '@/i18n/I18n'
import { useSite } from '@/lib/SiteContext'
import { useForecast } from '@/lib/weather'
import { loadTray } from '@/lib/trayConfig'
import { DRINKING_L_PER_PERSON_DAY, WHO_GDWQ, forecastNights, sizeKit } from '@/model'
import { Badge, ErrorBox, PageHead, Panel, Skel, btn, useFmt } from '@/components/thamad/bits'
import { cn } from '@/lib/utils'

type Use = 'drinking' | 'seedling' | 'custom'
const SEEDLING_L_DAY = 0.5

export default function Kit() {
  const { t, lang } = useI18n()
  const f = useFmt()
  const { site } = useSite()
  const fc = useForecast(site.lat, site.lon)
  const [use, setUse] = useState<Use>('custom')
  const [people, setPeople] = useState(1)
  const [custom, setCustom] = useState(1)
  const [nights, setNights] = useState(7)
  const tray = useMemo(loadTray, [])
  const fn = useMemo(() => (fc.status === 'ok' ? forecastNights(fc.weather, site, new Date(), tray) : []), [fc, site, tray])
  const perDay = use === 'drinking' ? people * DRINKING_L_PER_PERSON_DAY : use === 'seedling' ? SEEDLING_L_DAY : custom
  const need = perDay * nights
  const res = useMemo(() => sizeKit(need, nights, fn.map((n) => n.litres)), [need, nights, fn])

  const USES: { id: Use; icon: typeof Droplet; label: string }[] = [
    { id: 'drinking', icon: Droplet, label: t('kit.drinking') },
    { id: 'seedling', icon: Sprout, label: t('kit.seedling') },
    { id: 'custom', icon: SlidersHorizontal, label: t('kit.custom') },
  ]

  return (
    <div>
      <PageHead eyebrow={t('kit.eyebrow')} title={t('kit.title')} />
      <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        <Panel>
          <p className="mb-4 text-sm text-amber-100">{lang === 'ar' ? 'لم تُفحص جودة مياه الصينية. لا تشربها. أحجام المقارنة فقط.' : 'Tray water quality is untested. Do not drink it. Volumes are for comparison only.'}</p>
          <div className="eyebrow mb-3">{t('kit.use')}</div>
          <div className="grid grid-cols-3 gap-2">
            {USES.map((u) => (
              <button key={u.id} onClick={() => setUse(u.id)} data-testid={`button-use-${u.id}`} className={cn('rounded-2xl border p-2 sm:p-3 text-start text-xs min-w-0 [overflow-wrap:anywhere] transition-colors', use === u.id ? 'border-[hsl(38_50%_92%/.7)] bg-[hsl(38_50%_92%/.12)]' : 'border-[hsl(38_40%_90%/.12)] hover:border-[hsl(38_40%_90%/.3)]')}>
                <u.icon className="mb-2 h-4 w-4 text-[hsl(36_85%_72%)]" />{u.label}
              </button>
            ))}
          </div>
          <div className="mt-6 space-y-4">
            {use === 'drinking' && (
              <>
                <label className="block text-xs opacity-80">{t('kit.people')}<input type="number" min={1} value={people} onChange={(e) => setPeople(Math.max(0, Number(e.target.value)))} className={cn(btn.input, 'mt-1')} data-testid="input-people" /></label>
                <p className="flex flex-wrap items-center gap-2 text-xs opacity-75">
                  <span className="num">{DRINKING_L_PER_PERSON_DAY}</span> {t('kit.perPerson')} <a href={WHO_GDWQ.url} target="_blank" rel="noreferrer" className="underline decoration-dotted">{t('kit.whoNote')}</a> <Badge kind="source" />
                </p>
              </>
            )}
            {use === 'seedling' && <p className="flex items-center gap-2 text-xs opacity-75">{t('kit.seedlingNote')}</p>}
            {use === 'custom' && (
              <label className="block text-xs opacity-80">{t('kit.perDay')}<input type="number" min={0} step="0.1" value={custom} onChange={(e) => setCustom(Math.max(0, Number(e.target.value)))} className={cn(btn.input, 'mt-1')} data-testid="input-custom" /></label>
            )}
            <label className="block text-xs opacity-80">{t('kit.nights')}<input type="number" min={1} max={60} value={nights} onChange={(e) => setNights(Math.max(1, Math.round(Number(e.target.value))))} className={cn(btn.input, 'mt-1')} data-testid="input-nights" /></label>
            <div className="num flex items-center justify-between border-t border-[hsl(38_40%_90%/.1)] pt-4 text-sm">
              <span className="opacity-70">{t('kit.needTotal')}</span><span className="font-display text-2xl">{f.n(need, 1)} {t('unit.L')}</span>
            </div>
          </div>
        </Panel>

        <Panel delay={0.1} className="flex flex-col justify-center">
          {fc.status === 'loading' && <div className="space-y-4"><p className="text-xs opacity-60">{t('kit.loading')}</p><Skel className="h-32" /><Skel className="h-16" /></div>}
          {fc.status === 'error' && <ErrorBox text={t('tonight.forecastError')} retry={fc.retry} label={t('tonight.retry')} />}
          {fc.status === 'ok' && (!(need > 0) ? <p className="opacity-70">{t('kit.none')}</p> : !res || !Number.isFinite(res.trays.mid) ? <p className="opacity-70">{t('kit.zero')}</p> : (
            <motion.div key={`${need}-${nights}-${site.id}`} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
              <div className="mb-2 flex flex-wrap items-center gap-2 text-xs opacity-80">{t('kit.trays')} <Badge kind="modelled" /></div>
              <div className="num font-display text-[7rem] leading-none md:text-[9rem]" data-testid="text-trays">{f.n(res.trays.mid)}</div>
              <div className="num mt-1 text-sm opacity-70">{t('kit.rangeTrays', { low: f.n(res.trays.low), high: Number.isFinite(res.trays.high) ? f.n(res.trays.high) : '∞' })}</div>
              <div className="mt-8 grid sm:grid-cols-2 gap-6 border-t border-[hsl(38_40%_90%/.1)] pt-6">
                <div>
                  <div className="mb-2 flex flex-wrap items-center gap-2 text-xs opacity-80">{t('kit.litres')} <Badge kind="modelled" /></div>
                  <div className="num font-display text-4xl" data-testid="text-litres">{f.n(res.litres.mid, 1)}<span className="ms-1 font-sans text-sm opacity-60">{t('unit.L')}</span></div>
                  <div className="num text-[11px] opacity-60">{f.n(res.litres.low, 1)}–{f.n(res.litres.high, 1)}</div>
                </div>
                <div>
                  <div className="mb-2 flex flex-wrap items-center gap-2 text-xs opacity-80">{t('kit.perTrayNight')} <Badge kind="modelled" /></div>
                  <div className="num font-display text-4xl">{f.n(res.perTrayNight.mid * 1000)}<span className="ms-1 font-sans text-sm opacity-60">{t('unit.ml')}</span></div>
                  <div className="num text-[11px] opacity-60">{f.n(res.perTrayNight.low * 1000)}–{f.n(res.perTrayNight.high * 1000)}</div>
                </div>
              </div>
              <p className="mt-6 text-xs opacity-55">{t('kit.basis', { n: res.forecastNightsUsed, site: site.name[lang], gel: tray.dryGelGrams })}{nights > res.forecastNightsUsed ? ` ${t('kit.basisShort', { n: res.forecastNightsUsed })}` : ''}</p>
              <div className="mt-6 flex h-16 items-end gap-1" aria-hidden>
                {fn.map((n, i) => {
                  const max = Math.max(...fn.map((x) => x.litres.high), 1e-6)
                  return <motion.div key={i} title={`${f.day(n.uncover)} · ${f.n(n.litres.mid * 1000)} mL`} className="flex-1 rounded-t bg-[hsl(36_85%_70%/.7)]" initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ delay: i * 0.03 }} style={{ height: `${(n.litres.mid / max) * 100}%`, transformOrigin: 'bottom' }} />
                })}
              </div>
            </motion.div>
          ))}
        </Panel>
      </div>
    </div>
  )
}
