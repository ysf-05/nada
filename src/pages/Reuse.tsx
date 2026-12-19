import { useMemo, useState } from 'react'
import { ArrowRight, Download, RotateCcw, ChevronDown, ArrowUpRight, Droplets } from 'lucide-react'
import { Link } from 'wouter'
import { useI18n } from '@/i18n/I18n'
import { useSite } from '@/lib/SiteContext'
import { SITES, climateFor } from '@/lib/sites'
import { useSiteYield, type SiteYield } from '@/lib/yieldData'
import { AC_DEFAULT, useAcSetup } from '@/lib/acSetup'
import { download, useScenario } from '@/lib/scenario'
import { GROUNDWATER_SOURCE } from '@/model/condensate'
import { replay, example } from '@/model/reuse'
import { Badge, ErrorBox, Panel, Skel, btn, useFmt } from '@/components/thamad/bits'
import NumberField from '@/components/thamad/NumberField'

export default function Reuse() {
  const { t, lang } = useI18n()
  const { site } = useSite()
  const clim = climateFor(site)
  const y = useSiteYield(clim.id)
  const ar = lang === 'ar'
  const name = site.id === 'device' ? t('site.device') : site.name[lang]
  return (
    <div className="reuse">
      <header data-enter className="text-sky intro">
        <div className="eyebrow">
          {ar ? 'الظفرة · حماية المياه الجوفية' : 'Al Dhafra · Groundwater protection'}
        </div>
        <h1 className="font-display">
          {ar ? 'هل يمكن لمياه المكيّف أن تقلّل الضخ من البئر؟' : 'How much well water could your AC replace?'}
        </h1>
        <p>
          {ar
            ? 'يستنزف الضخ المفرط المياه الجوفية. يمكن لمديري المزارع الاستفادة من مياه التكثيف لري المساحات الخضراء بدلًا من تصريفها.'
            : 'Overpumping depletes Al Dhafra’s aquifers. Farm managers can check how much of a landscape irrigation line could run on water their AC drains away.'}
        </p>
      </header>
      {clim.id !== site.id && (
        <p className="veil mb-4 rounded-xl p-3 text-sm">
          {t('check.nearest', { site: SITES.find((s) => s.id === clim.id)!.name[lang], km: Math.round(clim.km) })}{' '}
          {clim.km > 40 &&
            (ar ? 'للمقارنة فقط، خارج نطاق الدراسة.' : 'Outside the study area. Use for comparison only.')}
        </p>
      )}
      {y.status === 'error' ? (
        <ErrorBox text={t('check.error')} retry={() => location.reload()} label={t('tonight.retry')} />
      ) : y.status === 'ok' && y.data.site === clim.id ? (
        <Analysis y={y.data} name={name} />
      ) : (
        <Skel className="h-80" />
      )}
    </div>
  )
}

function Analysis({ y, name }: { y: SiteYield; name: string }) {
  const { t, lang, locale } = useI18n()
  const tr = (en: string, ar: string) => (lang === 'ar' ? ar : en)
  const { n } = useFmt()
  const [ac, setAc] = useAcSetup()
  const [s, save] = useScenario()
  const [stress, setStress] = useState(false)
  const [month, setMonth] = useState<number | null>(null)
  const daily = y.condensate.schedules[ac.schedule].dailyMid
  const scale = (ac.flowM3h / y.condensate.flowM3h) * (stress ? 0.75 : 1)
  const r = useMemo(() => replay(daily, y.from, scale, s), [daily, y.from, scale, s])
  const noTank = useMemo(() => replay(daily, y.from, scale, { ...s, tank: 0 }), [daily, y.from, scale, s])
  const peak = r.months.reduce((a, b) => (a.used / a.days >= b.used / b.days ? a : b))
  const m = r.months[(month ?? peak.month) - 1]
  const monthName = (i: number, style: 'long' | 'short' = 'long') =>
    new Date(2024, i - 1, 15).toLocaleDateString(locale, { month: style })
  const litres = (x: number) => n(x, x > 0 && x < 10 ? 1 : 0) + ' ' + t('unit.L')
  const csv = () =>
    download(y.site + '-reuse', [
      [
        'basis',
        'climate',
        'start',
        'end',
        'ac_schedule',
        'outdoor_m3h',
        'yield_factor',
        'demand_L_day',
        'tank_L',
        'recovery_pct',
        'month',
        'days',
        'gross_L',
        'captured_L',
        'used_L',
        'overflow_L',
        'well_L',
        'backup_days',
      ],
      ...r.months.map((x) => [
        'modelled',
        y.site,
        y.from,
        y.to,
        ac.schedule,
        ac.flowM3h,
        stress ? 0.75 : 1,
        s.demand,
        s.tank,
        s.recovery,
        x.month,
        x.days,
        ...[x.generated, x.captured, x.used, x.spill, x.well].map((v) => v.toFixed(2)),
        x.backupDays,
      ]),
    ])
  const [price, setPrice] = useState(0)
  const [cost, setCost] = useState(0)
  const [upkeep, setUpkeep] = useState(0)
  const net = (price * r.displaced) / 1000 - upkeep
  const percent = (v: number) =>
    v > 0 && v < 0.001 ? '<0.1%' : v < 1 && v > 0.999 ? '>99.9%' : n(v * 100, 1) + '%'
  return (
    <div className="space-y-5">
      <Panel className="balance" data-testid="reuse-panel">
        <div className="balance-main">
          <div className="flex flex-wrap items-center gap-3">
            <span className="eyebrow">{name}</span>
            <Badge kind="modelled" />
            {stress && (
              <span className="text-sm text-amber-200">{tr('Stress test −25%', 'اختبار انخفاض 25%')}</span>
            )}
          </div>
          <div aria-live="polite" className="num">
            <div className="result-line">
              <strong data-testid="displaced">{n(r.displaced)}</strong> {tr('L / year', 'لتر سنويًا')}
            </div>
            <p className="text-base">
              {tr('of well water could be replaced', 'كمية مياه الآبار التي يمكن تعويضها')}
            </p>
          </div>
          <div className="water-split" aria-hidden>
            <div style={{ width: r.coverage * 100 + '%' }} />
          </div>
          <div className="split-labels num">
            <span>
              <i />
              {tr('AC reuse', 'مياه المكيّف')} <b data-testid="coverage">{percent(r.coverage)}</b>
            </span>
            <span>
              <i />
              {tr('Still from the well', 'المتبقي من البئر')} <b>{litres(r.total.well * r.annual)}</b>
            </span>
          </div>
          <p className="mt-4 text-sm text-white/85">
            {tr('Without reuse, this line draws ', 'دون إعادة الاستخدام يستهلك الخط ')}
            <b>{litres(s.demand * 365)}</b>
            {tr(' a year. ', ' سنويًا. ')}
            {r.total.backupDays > 0
              ? tr(
                  'Keep a backup for about ' + n(Math.ceil(r.total.backupDays * r.annual)) + ' days a year.',
                  'احتفظ بمصدر احتياطي لنحو ' + n(Math.ceil(r.total.backupDays * r.annual)) + ' يومًا سنويًا.',
                )
              : tr(
                  'All modelled days were covered. Keep a contingency supply.',
                  'غطّت المحاكاة كل الأيام. احتفظ بمصدر احتياطي.',
                )}
          </p>
          <div className="flex flex-wrap gap-2 mt-5">
            <Link href="/field" className={btn.primary} data-testid="start-pilot">
              {tr('Check against meters', 'قارن بقراءات العدادات')}
              <ArrowRight size={16} className="rtl:rotate-180" />
            </Link>
            <Link href="/hidden-water" className={btn.ghost}>
              {tr('Compare sites', 'قارن المواقع')}
            </Link>
          </div>
        </div>
        <div className="balance-controls">
          <div className="flex justify-between items-center gap-2">
            <h2 className="text-lg font-semibold">{tr('Irrigation scenario', 'سيناريو الري')}</h2>
            <button
              className="flex items-center gap-1 text-xs p-1 hover:underline"
              onClick={() => {
                save(example)
                setAc(AC_DEFAULT)
                setMonth(null)
                setStress(false)
                setPrice(0)
                setCost(0)
                setUpkeep(0)
              }}
            >
              <RotateCcw size={13} />
              {tr('Reset', 'إعادة ضبط')}
            </button>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <NumberField
              id="demand"
              label={tr('Demand (L/day)', 'الطلب (لتر/يوم)')}
              min={1}
              value={s.demand}
              onChange={(demand) => save({ ...s, demand })}
            />
            <NumberField
              id="tank"
              label={tr('Storage (L)', 'الخزان (لتر)')}
              value={s.tank}
              onChange={(tank) => save({ ...s, tank })}
            />
            <NumberField
              id="flow"
              label={tr('Outdoor air (m³/h)', 'هواء خارجي (م³/س)')}
              value={ac.flowM3h}
              onChange={(flowM3h) => setAc({ ...ac, flowM3h })}
            />
            <NumberField
              id="recovery"
              label={tr('Recovery (%)', 'الاسترداد (%)')}
              value={s.recovery}
              max={100}
              onChange={(recovery) => save({ ...s, recovery })}
            />
          </div>
          <div className="schedule" role="group" aria-label={tr('Ventilation schedule', 'جدول التهوية')}>
            {(['allDay', 'day'] as const).map((v) => (
              <button
                key={v}
                aria-pressed={ac.schedule === v}
                onClick={() => setAc({ ...ac, schedule: v })}
                data-testid={'schedule-' + v}
              >
                {v === 'day' ? '07:00 – 18:00' : tr('24 hours', '24 ساعة')}
              </button>
            ))}
          </div>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              className="size-4 accent-teal-300"
              data-testid="stress"
              checked={stress}
              onChange={(e) => setStress(e.target.checked)}
            />
            {tr('Test 25% less AC water here', 'اختبر انخفاض مياه المكيّف 25% هنا')}
          </label>
          <p className="text-xs text-white/80">
            {tr(
              'Example inputs. Use the outdoor air intake on the ventilation sheet. Exclude recirculated air. Recovery is the share collected after losses.',
              'القيم مثال. استخدم تدفق الهواء الخارجي من مواصفات التهوية، لا سرعة مروحة المكيّف المنفصل. الاسترداد هو نسبة المياه المجمّعة بعد الفاقد.',
            )}
          </p>
        </div>
      </Panel>

      <Panel data-testid="seasonality">
        <div className="flex flex-wrap gap-3 items-center justify-between">
          <h2 className="font-display text-3xl">{tr('When will you need the well?', 'متى تحتاج إلى البئر؟')}</h2>
          <button className={btn.ghost} onClick={csv} data-testid="reuse-csv">
            <Download size={15} />
            {tr('Monthly CSV', 'بيانات شهرية CSV')}
          </button>
        </div>
        <p className="mt-2 text-sm text-white/80">
          {tr(
            'Select a month to see how much of each day’s demand the AC could cover on average.',
            'اختر شهرًا لمعرفة متوسط ما يغطّيه المكيّف من الطلب اليومي.',
          )}
        </p>
        <div className="season-grid">
          <div className="season-bars num">
            {r.months.map((x) => {
              const fraction = x.used / x.days / s.demand
              return (
                <button
                  key={x.month}
                  aria-pressed={m === x}
                  onClick={() => setMonth(x.month)}
                  aria-label={monthName(x.month) + ' ' + percent(fraction)}
                  title={monthName(x.month) + ' · ' + percent(fraction)}
                >
                  <span className="season-pct">{n(fraction * 100)}%</span>
                  <span className="season-track">
                    <i style={{ height: fraction * 100 + '%' }} />
                  </span>
                  <span className="max-sm:hidden">{monthName(x.month, 'short')}</span>
                  <span className="sm:hidden">{x.month}</span>
                </button>
              )
            })}
          </div>
          <div className="month-readout num" aria-live="polite">
            <h3>
              {monthName(m.month)} · {tr('daily average', 'المتوسط اليومي')}
            </h3>
            {[
              [tr('AC reused', 'من المكيّف'), litres(m.used / m.days)],
              [tr('Well supply', 'من البئر'), litres(m.well / m.days)],
              [tr('Overflow', 'الفائض'), litres(m.spill / m.days)],
            ].map(([label, v]) => (
              <div key={label}>
                <span>{label}</span>
                <b>{v}</b>
              </div>
            ))}
          </div>
        </div>
        <div className="border-t border-white/15 pt-4 text-sm">
          {s.tank > 0
            ? tr('What the tank adds', 'أثر الخزان')
            : tr('Same-day reuse only', 'إعادة الاستخدام في اليوم نفسه فقط')}{' '}
          ·{' '}
          <b className="text-teal-200">
            {litres(Math.max(0, r.displaced - noTank.displaced))} {tr('extra per year', 'إضافي سنويًا')}
          </b>
          <p className="mt-1 text-white/80">
            {tr('With no storage, the line could use ', 'دون تخزين، يمكن للخط استخدام ')}
            {litres(noTank.displaced)}
            {tr(' a year. At the selected capacity, ', ' سنويًا. مع السعة المختارة، ')}
            {litres(r.total.spill * r.annual)}
            {tr(' would still overflow.', ' ستفيض سنويًا.')}
          </p>
        </div>
        <details className="details">
          <summary>
            {tr('Would recovery pay for itself?', 'هل يغطي التوفير تكاليف الاسترداد؟')}
            <ChevronDown size={16} />
          </summary>
          <p>
            {tr(
              'Use local quotes. Include pumping, testing, treatment and maintenance. Enter the marginal cost of well water, without fixed charges.',
              'استخدم عروض أسعار محلية تشمل الضخ والفحص والمعالجة والصيانة. أدخل تكلفة مياه البئر دون الرسوم الثابتة.',
            )}
          </p>
          <div className="grid sm:grid-cols-3 gap-3 my-4">
            <NumberField
              id="price"
              label={tr('Well cost (AED/m³)', 'تكلفة البئر (درهم/م³)')}
              value={price}
              onChange={setPrice}
            />
            <NumberField
              id="install"
              label={tr('Installation (AED)', 'التركيب (درهم)')}
              value={cost}
              onChange={setCost}
            />
            <NumberField
              id="upkeep"
              label={tr('Running cost (AED/year)', 'التشغيل (درهم/سنة)')}
              value={upkeep}
              onChange={setUpkeep}
            />
          </div>
          <b>
            {price === 0
              ? tr('Enter your water cost to estimate savings.', 'أدخل تكلفة المياه لتقدير الوفر.')
              : tr('Net per year', 'الصافي سنويًا') +
                ' · ' +
                n(net, 2) +
                ' AED · ' +
                (net <= 0
                  ? tr('No payback', 'لا عائد')
                  : cost
                    ? tr('Simple payback in ', 'استرداد التكلفة خلال ') + n(cost / net, 1) + tr(' years', ' سنة')
                    : tr('Enter installation cost for payback', 'أدخل تكلفة التركيب لحساب فترة الاسترداد'))}
          </b>
        </details>
        <details className="details">
          <summary>
            {tr('Data, assumptions and limits', 'البيانات والافتراضات والحدود')}
            <ChevronDown size={16} />
          </summary>
          <p>
            ERA5 · {y.from} – {y.to} · {n(r.total.days)}{' '}
            {tr(
              'days via Open-Meteo. Daily mid case, 11 °C coil outlet and cooling from 22 °C. The tank starts empty. Each day we use captured water first, store the surplus and draw any deficit from the well. Totals scale to 365 days. This assumes constant demand, same-day access, no tank losses and no existing reuse.',
              'يومًا عبر Open-Meteo. السيناريو الأوسط بمخرج ملف عند 11° وتبريد من 22°. يبدأ الخزان فارغًا ونستخدم الماء المسترد أولًا ونخزّن الفائض ونعوّض العجز من البئر. نحسب الإجمالي على 365 يومًا بطلب ثابت واستخدام في اليوم نفسه ودون فاقد تخزين أو إعادة استخدام سابقة.',
            )}
          </p>
          <p className="my-2">
            {tr(
              'The 25% stress test is illustrative. It affects this page only. See how local station weather changed the estimate at Delma.',
              'اختبار انخفاض 25% توضيحي ويخص هذه الصفحة فقط. اطّلع على تأثير طقس المحطة المحلية في دلما.',
            )}{' '}
            <Link href="/proof" className="underline">
              {t('nav.proof')}
            </Link>
          </p>
          <Link href="/method" className="underline">
            {t('nav.method')}
          </Link>
        </details>
      </Panel>
      <Panel className="grid gap-6 md:grid-cols-2">
        <div>
          <div className="eyebrow">{tr('Why groundwater?', 'لماذا المياه الجوفية؟')}</div>
          <p className="my-3 text-sm">{t('why.protectText')}</p>
          <a
            href={GROUNDWATER_SOURCE.url}
            className="inline-flex items-center gap-1 text-xs underline"
            target="_blank"
            rel="noreferrer"
          >
            {t('why.source')}
            <ArrowUpRight size={14} />
          </a>
        </div>
        <div>
          <div className="eyebrow">{tr('Before installing', 'قبل التركيب')}</div>
          <p className="my-3 text-sm">
            {tr(
              'Check the drain and well meters first. Only count reuse that reduces pumping. Keep condensate separate from drinking water and have a qualified operator check water quality and local requirements before reuse.',
              'افحص عدّادات التصريف والبئر أولًا. احسب فقط ما يخفّض الضخ. افصل مياه التكثيف عن مياه الشرب وتحقق مع مختص من الجودة والمتطلبات المحلية قبل الاستخدام.',
            )}
          </p>
          <Link className="inline-flex items-center gap-2 text-sm underline" href="/yield">
            <Droplets size={15} />
            {tr('Explore machines, trays and AC output', 'استكشف إنتاج الأجهزة والصواني والمكيّفات')}
          </Link>
        </div>
      </Panel>
    </div>
  )
}
