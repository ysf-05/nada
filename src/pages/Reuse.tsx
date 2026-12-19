import { lazy, Suspense, useState } from 'react'
import { Link } from 'wouter'
import {
  ArrowRight,
  Check,
  Clock3,
  Download,
  Droplets,
  MapPin,
  Printer,
  RotateCcw,
  ChevronDown,
  SlidersHorizontal,
  Wind,
  CalendarClock,
  ChartColumn,
  Coins,
  Container,
  ClipboardCheck,
  BookOpen,
} from 'lucide-react'
import { WaterCycle } from '@/components/thamad/WaterCycle'
import LineEstimate from '@/components/thamad/LineEstimate'
import StartPlan from '@/components/thamad/StartPlan'
import { focusPlan } from '@/components/thamad/focusPlan'
import QuoteCheck from '@/components/thamad/QuoteCheck'
import { costLabel } from '@/model/tariffs'
import { budget } from '@/model/budget'
import NumberField from '@/components/thamad/NumberField'
import { SitePicker } from '@/components/thamad/Shell'
import { usePlan, useModel, clock } from '@/lib/planner'
import { baseline, limits, type Analysis, type Plan } from '@/model/hourly'
import { download } from '@/lib/scenario'

const PlanExamples = lazy(() => import('@/components/thamad/PlanExamples'))

function Inputs({ result }: { result: Analysis | null | undefined }) {
  const { p, change, tr, site, lang, setSiteId, climate, record, L, n } = usePlan()
  const help: Partial<Record<keyof typeof limits, string>> = {
    demand: tr('How much you pump for this line today.', 'استهلاك هذا الخط قبل إعادة الاستخدام.'),
    tank: tr(
      'Water you can store for later. Enter 0 for direct use.',
      'ما يمكن حفظه للريّ التالي. أدخل 0 إذا لم يوجد خزان.',
    ),
    start: tr('We check if AC water is ready by then.', 'نحسب كمية المياه المتاحة عند بدء الريّ.'),
    duration: tr('We spread daily use over these hours.', 'نوزّع كمية الريّ اليومية على هذه الساعات.'),
    flow: tr(
      'Fresh air entering the AC. Exclude recirculated air. Ask maintenance.',
      'اطلب من الفني تدفق الهواء النقي فقط، دون الهواء المعاد تدويره.',
    ),
    recovery: tr(
      'Share of condensed water that reaches the collection pipe.',
      'نسبة الماء المتكثّف التي تصل إلى أنبوب الجمع.',
    ),
    acStart: tr('When cooling begins each day.', 'موعد بدء التبريد يومياً.'),
    acHours: tr('Hours of cooling from that start time.', 'ساعات التبريد من وقت البدء.'),
    drain: tr('What you collected in 24 hours, after losses.', 'ما جمعته خلال 24 ساعة بعد الفاقد.'),
  }
  const field = (id: keyof typeof limits, label: string) => (
    <NumberField
      {...{ id, label }}
      hint={help[id]}
      value={p[id]}
      min={limits[id][0]}
      max={limits[id][1]}
      onChange={(v) => change(id === 'tank' ? { tank: v, enteredTank: v } : { [id]: v })}
    />
  )
  const select = (id: 'start' | 'acStart' | 'duration' | 'acHours', label: string) => {
    const hour = limits[id][0] === 0
    return (
      <label>
        {label}
        <select
          data-testid={id}
          value={p[id]}
          onChange={(e) =>
            change(
              id === 'start'
                ? { start: +e.target.value, enteredStart: +e.target.value }
                : { [id]: +e.target.value },
            )
          }
        >
          {Array.from({ length: 24 }, (_, i) => (
            <option key={i} value={hour ? i : i + 1}>
              {hour ? clock(i) : i + 1 + ' ' + tr('h', 'س')}
            </option>
          ))}
        </select>
        <span className="field-help">{help[id]}</span>
      </label>
    )
  }
  return (
    <section id="setup" tabIndex={-1} className="surface inputs">
      <div className="row">
        <h2>
          <span className="step">1</span>
          {tr('Set up your irrigation line', 'أدخل بيانات خط الري')}
        </h2>
        <button
          className="minor"
          data-testid="reset"
          onClick={() => {
            change(baseline)
            setSiteId('liwa-village')
          }}
        >
          <RotateCcw size={14} />
          {tr('Reset', 'إعادة الضبط')}
        </button>
      </div>
      <div className="row site-row">
        <b>
          <MapPin size={16} />
          {tr('Farm area', 'منطقة المزرعة')}
        </b>
        <SitePicker />
      </div>
      <p className="hint">
        {p.measured
          ? tr(
              'The daily amount you enter replaces the weather estimate.',
              'تحل الكمية التي تدخلها محل التقدير المعتمد على الطقس.',
            )
          : tr(
              'We use local temperature and humidity to estimate how much moisture the AC removes each hour.',
              'نستخدم الحرارة والرطوبة المحليتين لتقدير كمية الماء التي يزيلها المكيّف كل ساعة.',
            )}
      </p>
      {record.id !== site.id && (
        <p className="hint">
          {tr('Nearest record', 'أقرب سجل')} · {climate.name[lang]} · {Math.round(record.km)} {tr('km', 'كم')}
          {record.km > 50 &&
            tr(
              ' · Too far for a local estimate. Choose a listed site.',
              ' · الموقع بعيد جداً. اختر موقعاً من القائمة.',
            )}
        </p>
      )}
      <div className="fields">
        {field('demand', tr('Line use (L/day)', 'استهلاك الخط (لتر/يوم)'))}
        {field('tank', tr('Tank size (L)', 'سعة الخزان (لتر)'))}
        {select('start', tr('Watering starts', 'بدء الري'))}
        {select('duration', tr('Watering duration', 'مدة الري'))}
      </div>
      <LineEstimate />
      <div className="rule" />
      <h3>
        <Droplets size={17} />
        {tr('How much water drains from the AC?', 'ما كمية المياه الخارجة من المكيّف؟')}
      </h3>
      <div className="switcher">
        {[false, true].map((v) => (
          <button
            key={String(v)}
            aria-pressed={p.measured === v}
            data-testid={v ? 'drain-mode' : 'weather-mode'}
            onClick={() => change({ measured: v })}
          >
            {v ? tr('I know the litres', 'أعرف الكمية') : tr('Estimate from weather', 'تقدير حسب الطقس')}
          </button>
        ))}
      </div>
      {p.measured ? (
        <>
          <div className="fields">
            {field('drain', tr('Collected (L/day)', 'المجمّع (لتر/يوم)'))}
            {select('acHours', tr('AC runtime', 'مدة التشغيل'))}
            {select('acStart', tr('AC starts', 'بدء التشغيل'))}
          </div>
          <p className="hint">
            {tr(
              'We spread this amount over the AC hours and repeat it daily. Try a winter reading too.',
              'نوزّع هذه الكمية على ساعات التبريد ونكرّرها يومياً. جرّب أيضاً قراءة شتوية.',
            )}
          </p>
        </>
      ) : (
        <>
          <p className="hint">
            {tr(
              'As the AC cools humid air, water forms on the coil. Use weather for outdoor-air systems. For split AC, measure the drain and choose “I know the litres”.',
              'يتكثّف الماء على ملف التبريد عند تبريد الهواء الرطب. استخدم الطقس للأنظمة التي تسحب هواءً خارجياً. للمكيّف المنفصل قِس مياه التصريف واختر «أعرف الكمية».',
            )}
          </p>
          <details className="ac-settings">
            <summary>
              <span className="ac-title">
                <SlidersHorizontal size={16} />
                {tr('AC settings', 'إعدادات المكيّف')}
                <ChevronDown size={16} />
              </span>
              <span className="ac-readouts">
                <span>
                  <span>
                    <Wind size={14} />
                    {tr('Outdoor air', 'الهواء الخارجي')}
                  </span>
                  <bdi dir="ltr">
                    {p.flow.toLocaleString('en-GB', { maximumFractionDigits: 6 })} <small>m³/h</small>
                  </bdi>
                </span>
                <span>
                  <span>
                    <Droplets size={14} />
                    {tr('Collected', 'نسبة الجمع')}
                  </span>
                  <bdi dir="ltr">{p.recovery}%</bdi>
                </span>
                <span>
                  <span>
                    <Clock3 size={14} />
                    {tr('Runtime', 'مدة التشغيل')}
                  </span>
                  <bdi>
                    {p.acHours} <small>{tr('h/day', 'س/يوم')}</small>
                  </bdi>
                </span>
              </span>
            </summary>
            <div className="fields">
              {field('flow', tr('Outdoor air (m³/h)', 'هواء خارجي (م³/س)'))}
              {field('recovery', tr('Collected (%)', 'نسبة الجمع (%)'))}
              {select('acStart', tr('AC starts', 'بدء التشغيل'))}
              {select('acHours', tr('AC runtime', 'مدة التشغيل'))}
            </div>
            <p className="hint">
              {tr(
                'The initial settings are an example. More humid air can produce more water. Running longer only helps when the coil is cold enough for condensation.',
                'الإعدادات الأولية مثال. قد يزيد إنتاج الماء مع الرطوبة. إطالة التشغيل تفيد فقط عندما يبرد الملف بما يكفي للتكثّف.',
              )}
            </p>
          </details>
        </>
      )}
      <div className="supply-readout" aria-live="polite">
        <Droplets size={17} />
        <span>
          {tr('AC water collected', 'مياه المكيّف المجمّعة')}
          <small>{tr('Daily average before overflow', 'المتوسط اليومي قبل الفائض')}</small>
        </span>
        <strong data-testid="capture-day">
          {result ? n(result.total.captured / result.total.days, 1) : result === null ? '—' : '…'}{' '}
          {tr('L/day', 'لتر/يوم')}
        </strong>
      </div>
      <a href="#balance" className="action jump">
        {tr('See my estimate', 'عرض التقدير')}
        <ArrowRight size={16} />
      </a>
      <div className="print-only">
        {site.name[lang]} · {p.demand} {L} · {clock(p.start)} · {p.tank} {L}
      </div>
    </section>
  )
}

function Summary({
  r,
  p,
  site,
  checkCost,
}: {
  r: Analysis
  p: Plan
  checkCost: () => void
  site: ReturnType<typeof usePlan>['site']
}) {
  const { tr, n, lang, L, yr, percent } = usePlan()
  const ratio = r.coverage * 100
  const years = r.years.map((y) => (365 * y.used) / y.days)
  return (
    <>
      <div className="row">
        <h2>
          <span className="step">2</span>
          {tr('Your water balance', 'ميزان المياه')}
        </h2>
        <span className="badge">
          {p.measured ? tr('Daily scenario', 'سيناريو يومي') : tr('Modelled', 'تقدير')}
        </span>
      </div>
      <p className="initial-demand">
        {tr('Without reuse, this line would draw', 'من دون إعادة الاستخدام، يحتاج هذا الخط إلى')}{' '}
        <bdi>
          {n(p.demand * 365, Number.isInteger(p.demand * 365) ? 0 : 2)} {yr}
        </bdi>{' '}
        {tr('from the well.', 'من البئر.')} {tr('After reuse, the well supplies', 'بعدها تغطّي البئر')}{' '}
        <bdi dir="ltr">{percent(100 - ratio)}</bdi> {tr('of demand.', 'من الاحتياج.')}
      </p>
      <div className="balance" data-wide={p.demand >= 2740}>
        <div className="donut">
          <svg viewBox="0 0 120 120" aria-hidden>
            <circle cx="60" cy="60" r="53" />
            <circle
              cx="60"
              cy="60"
              r="53"
              pathLength="100"
              strokeDasharray={ratio + ' 100'}
              transform="rotate(-90 60 60)"
            />
          </svg>
          <div>
            <strong dir="ltr">{percent(ratio)}</strong>
            {tr('less pumping', 'خفض الضخ')}
          </div>
        </div>
        <div>
          <p className="label">{tr('AC water reused', 'مياه المكيّف المعاد استخدامها')}</p>
          <div className="quantity">
            <strong className="big" data-testid="displaced">
              {n(r.used)}
            </strong>{' '}
            <span>{yr}</span>
          </div>
          <p className="label well">{tr('Still needed from the well', 'المتبقي من البئر')}</p>
          <div className="quantity">
            <strong className="mid">{n(r.total.well * r.annual)}</strong> <span>{yr}</span>
          </div>
        </div>
      </div>
      <div className="water-ledger">
        <h3>{tr('Where the AC water goes', 'أين تذهب مياه المكيّف؟')}</h3>
        <div>
          {[
            [tr('Collected', 'المجمّع'), r.total.captured],
            [tr('To the line', 'إلى خط الريّ'), r.total.used],
            [tr('Overflow', 'الفائض'), r.total.spill],
          ].map(([label, v]) => (
            <div key={label}>
              {label}
              <bdi>
                {n(Number(v) * r.annual)} {L}
              </bdi>
            </div>
          ))}
        </div>
        <p className="hint">
          {tr(
            'Yearly averages. Only the water reaching the line counts towards savings.',
            'متوسطات سنوية. ينخفض الضخ فقط بمقدار الماء الذي يصل إلى الخط وقت الريّ.',
          )}
        </p>
      </div>
      <div className="insight">
        <div className="cycle-line">
          <h3>
            <Container size={18} />
            {p.tank ? tr('What the tank adds', 'ما يوفّره الخزان') : tr('Without a tank', 'بدون خزان')}
          </h3>
          <WaterCycle cycles={r.cycles} plan={p} place={site.name[lang]} />
        </div>
        <p>
          {p.tank ? (
            <>
              <b>
                {n(Math.max(0, r.used - r.tanks[0].used))} {yr}
              </b>{' '}
              {tr(
                'more than direct reuse at the same hour.',
                'إضافية مقارنة بالاستخدام المباشر في الموعد نفسه.',
              )}
            </>
          ) : (
            tr(
              'Only water collected during irrigation can reach the line.',
              'يمكن استخدام المياه المجمعة أثناء الري فقط.',
            )
          )}{' '}
          {r.total.backup * r.annual < 0.5 ? (
            tr(
              'Almost all demand is met in this scenario. Keep backup available.',
              'يغطي هذا السيناريو معظم الاحتياج. احتفظ بمصدر احتياطي.',
            )
          ) : (
            <>
              {tr('The well is still needed on about', 'ستحتاج إلى البئر لنحو')}{' '}
              <b>
                {n(r.total.backup * r.annual)} {tr('days a year.', 'يوماً سنوياً.')}
              </b>
            </>
          )}
        </p>
        {p.tank > 0 && (
          <button data-testid="check-tank" className="quote-link" onClick={checkCost}>
            {tr('Would the tank pay for itself?', 'هل تسترد تكلفة الخزان؟')} <ArrowRight size={15} />
          </button>
        )}
      </div>
      <div className="stats">
        <div>
          {tr('If collection drops 25%', 'إذا انخفض الجمع 25٪')}
          <b>
            {n(r.lower)} {yr}
          </b>
        </div>
        <div>
          {p.measured
            ? tr('Overflow per day', 'الفائض اليومي')
            : tr('Lowest to highest year', 'من أدنى سنة إلى أعلاها')}
          <b>
            {p.measured ? (
              n(r.total.spill / r.total.days, 1) + ' ' + L
            ) : (
              <>
                <bdi dir="ltr">
                  {n(Math.min(...years))} – {n(Math.max(...years))}
                </bdi>{' '}
                {L}
              </>
            )}
          </b>
        </div>
      </div>
      <a className="action" href="#options">
        {tr('Compare tanks & times', 'قارن الخزانات والمواعيد')} <ArrowRight size={16} />
      </a>
      <p className="hint">
        {tr(
          'For landscape irrigation only. Check water quality and plumbing with a qualified operator.',
          'لريّ المسطحات الخضراء فقط. تحقّق من جودة المياه والتوصيلات مع مختص.',
        )}
      </p>
    </>
  )
}

function Trends({ r, p }: { r: Analysis; p: Plan }) {
  const { tr, n, L, lang } = usePlan()
  const month = (i: number) =>
    new Date(2025, i, 1).toLocaleString(lang === 'ar' ? 'ar-AE' : 'en', { month: 'short' })
  const [focus, setFocus] = useState(0)
  const m = r.months[focus]
  return (
    <>
      <div className="row">
        <h3>{tr('Average daily irrigation by month', 'متوسط الري اليومي حسب الشهر')}</h3>
        <div className="flex items-center gap-4">
          <span className="label">{tr('AC', 'التكييف')}</span>
          <span className="label well">{tr('Well', 'البئر')}</span>
        </div>
      </div>
      <div className="chart">
        {r.months.map((v, i) => (
          <button
            key={i}
            aria-pressed={i === focus}
            onClick={() => setFocus(i)}
            aria-label={[
              month(i),
              tr('AC', 'التكييف'),
              n(v.used / v.days, 1),
              L,
              tr('Well', 'البئر'),
              n(v.well / v.days, 1),
              L,
            ].join(' ')}
          >
            <i>
              <em style={{ height: (100 * v.used) / v.days / p.demand + '%' }} />
            </i>
            <span>{lang === 'ar' ? i + 1 : month(i)}</span>
          </button>
        ))}
      </div>
      <p className="reading">
        <b>{month(focus)}</b> · {tr('AC', 'التكييف')} {n(m.used / m.days, 1)} {L} · {tr('Well', 'البئر')}{' '}
        {n(m.well / m.days, 1)} {L} · {tr('Overflow', 'فائض')} {n(m.spill / m.days, 1)} {L}
      </p>
      <details>
        <summary>
          {tr('Monthly figures in litres per day', 'الأرقام الشهرية باللتر يومياً')}
          <ChevronDown size={16} />
        </summary>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                {[
                  tr('Month', 'الشهر'),
                  tr('Captured', 'المجمّع'),
                  tr('Reused', 'مياه التكييف'),
                  tr('Well', 'البئر'),
                  tr('Overflow', 'الفائض'),
                ].map((x) => (
                  <th key={x}>{x}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {r.months.map((v, i) => (
                <tr key={i}>
                  <th scope="row">{month(i)}</th>
                  {[v.captured, v.used, v.well, v.spill].map((q, j) => (
                    <td key={j}>{n(q / v.days, 1)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </>
  )
}

function DirectComparison({ r, p, pending }: { r: Analysis; p: Plan; pending: boolean }) {
  const { tr, n, yr, change } = usePlan()
  const pick = (hour: number) => change({ directHour: hour })
  const [undo, remember] = useState<{ tank: number; start: number; applied: number } | null>(null)
  const { best, used } = r.direct
  const h = p.directHour < 0 ? best : p.directHour
  const gap = used[h] - r.used
  const delta = Math.abs(gap)
  return (
    <details className="direct-check">
      <summary data-testid="compare-direct">
        <CalendarClock size={17} />
        {tr('Could timing replace a tank?', 'هل يغني تغيير موعد الري عن الخزان؟')}
        <ChevronDown size={16} />
      </summary>
      <p className="hint">
        {tr(
          'All 24 start times, same daily water and duration. Only AC water available during watering counts. Choose a time that suits the plants.',
          'نقارن 24 موعداً لبدء الري بالكمية والمدة نفسيهما. نحسب فقط مياه التكييف المتاحة أثناء الري. اختر موعداً يناسب النباتات.',
        )}
      </p>
      <div className="direct-row">
        <label>
          {tr('Start without storage', 'بدء الري بلا خزان')}
          <select dir="ltr" data-testid="direct-hour" value={h} onChange={(e) => pick(Number(e.target.value))}>
            {used.map((_, i) => (
              <option value={i} key={i}>
                {clock(i)}
                {best === i && used[i] > 0 ? ' · ' + tr('Best match', 'أفضل توافق') : ''}
              </option>
            ))}
          </select>
        </label>
        <div>
          {tr('AC reuse in your plan', 'مياه التكييف في خطتك')}
          <strong>
            {n(r.used)} {yr}
          </strong>
        </div>
        <div>
          {tr('AC reuse without a tank', 'مياه التكييف بلا خزان')}
          <strong data-testid="direct-amount">
            {n(used[h])} {yr}
          </strong>
        </div>
      </div>
      <div className="row">
        <p role="status" className="hint">
          {used[best] === 0 ? (
            tr('No AC water is available in this scenario.', 'لا تتوفر مياه من المكيّف في هذا السيناريو.')
          ) : delta < 0.5 ? (
            tr('Less than one litre difference per year.', 'الفارق أقل من لتر سنوياً.')
          ) : (
            <>
              <bdi>
                {n(delta)} {yr}
              </bdi>
              {gap > 0
                ? tr(' less pumping without a tank.', ' انخفاض في الضخ دون خزان.')
                : tr(' more pumping without a tank.', ' زيادة في الضخ دون خزان.')}
            </>
          )}
        </p>
        {used[h] > 0 && (p.tank !== 0 || p.start !== h) && (
          <button
            disabled={pending}
            className="action"
            data-testid="apply-direct"
            onClick={() => {
              remember({ tank: p.tank, start: p.start, applied: h })
              change({
                tank: 0,
                start: h,
                directHour: h,
                enteredTank: p.enteredTank ?? p.tank,
                enteredStart: p.enteredStart ?? p.start,
              })
            }}
          >
            {tr('Use without tank', 'اعتمد الخطة دون خزان')}
            <Check size={16} />
          </button>
        )}
        {undo && p.tank === 0 && p.start === undo.applied && h === p.start && (
          <button
            className="minor"
            data-testid="undo-direct"
            disabled={pending}
            onClick={() => {
              change({ tank: undo.tank, start: undo.start })
              remember(null)
            }}
          >
            <RotateCcw size={15} />
            {tr('Restore time and tank', 'استعادة الموعد وسعة الخزان')}
          </button>
        )}
      </div>
    </details>
  )
}

function Options({
  r,
  tab,
  setTab,
  pending,
  settled,
}: {
  r: Analysis
  pending: boolean
  settled: Plan
  tab: number
  setTab: (v: number) => void
}) {
  const { p, tr, change, yr, n, L, site, record } = usePlan()

  const choices = [
    [tr('Tank', 'الخزان'), Container],
    [tr('Timing', 'التوقيت'), Clock3],
    [tr('Months', 'الأشهر'), ChartColumn],
    [tr('Cost', 'التكلفة'), Coins],
    [tr('Examples', 'أمثلة'), BookOpen],
  ] as const
  const rows =
    tab === 0
      ? r.tanks.map((t) => ({ v: t.tank, used: t.used }))
      : r.times.map((t) => ({ v: t.start, used: t.used }))
  const chosen = tab === 0 ? p.tank : p.start
  const target = tab === 0 ? r.smallest.tank : r.best.start
  const format = (v: number) => (tab === 0 ? n(v, Number.isInteger(v) ? 0 : 2) + ' ' + L : clock(v))
  function csv() {
    download(site.id + '-hourly-plan', [
      [
        'site',
        'scenario',
        'weather_record',
        'start_hour',
        'duration_h',
        'demand_L_day',
        'tank_L',
        'ac_start',
        'ac_hours',
        'outside_m3_h',
        'collection_pct',
        'fixed_L_day',
        'month',
        'days',
        'captured_L_day',
        'used_L_day',
        'well_L_day',
        'spill_L_day',
        'well_days_pct',
      ],
      ...r.months.map((v, i) => [
        site.id,
        p.measured ? 'fixed_daily' : 'weather_2010_2025',
        p.measured ? '' : record.id,
        p.start,
        p.duration,
        p.demand,
        p.tank,
        p.acStart,
        p.acHours,
        p.measured ? '' : p.flow,
        p.measured ? '' : p.recovery,
        p.measured ? p.drain : '',
        i + 1,
        v.days,
        ...[v.captured, v.used, v.well, v.spill, v.backup * 100].map((q) => +(q / v.days).toFixed(3)),
      ]),
    ])
  }
  return (
    <>
      <section id="options" tabIndex={-1} className="surface options">
        <div className="row">
          <h2>
            <span className="step">3</span>
            {tr('Compare your options', 'قارن الخيارات')}
          </h2>
          <div className="export">
            <button disabled={pending} className="minor" onClick={csv} data-testid="reuse-csv">
              <Download size={15} /> CSV
            </button>
            <button disabled={pending} className="minor" onClick={() => window.print()}>
              <Printer size={15} />
              {tr('Print', 'طباعة')}
            </button>
          </div>
        </div>
        <div className="switcher option-tabs">
          {choices.map(([label, Icon], i) => (
            <button data-testid={'tab-' + i} key={i} onClick={() => setTab(i)} aria-pressed={tab === i}>
              <Icon size={16} />
              {label}
            </button>
          ))}
        </div>
        {tab < 2 ? (
          <div className="compare">
            <div>
              <h3>
                {tab === 0
                  ? tr('How small could the tank be?', 'ما أصغر سعة مناسبة؟')
                  : tr('Could a different start time help?', 'هل يفيد تغيير موعد الري؟')}
              </h3>
              <strong className="big" dir="auto">
                {r.used === 0 && rows.every((a) => !a.used) ? '—' : format(target)}
              </strong>
              <p>
                {rows.every((a) => !a.used) ? (
                  tr(
                    'No reuse in these cases. Check supply and overlap.',
                    'لا توجد مياه مستخدمة. تحقّق من الكمية والتوقيت.',
                  )
                ) : tab === 0 ? (
                  <>
                    {tr(
                      'Smallest size tested that delivers 95% or more of the reuse with',
                      'أصغر سعة مختبرة توفر 95٪ على الأقل من إعادة الاستخدام بخزان',
                    )}{' '}
                    {format(rows.at(-1)!.v)}.
                  </>
                ) : (
                  <>
                    {tr(
                      'Best match among these times. Check that it suits your plants.',
                      'أفضل توافق بين هذه الأوقات. تحقّق من ملاءمته للنباتات.',
                    )}
                  </>
                )}
              </p>
              {tab === 1 && r.best.used > r.used + 0.5 && (
                <p className="reading">
                  +{n(r.best.used - r.used)} {yr} · {tr('same tank', 'الخزان نفسه')}
                </p>
              )}
              <p className="hint">{tr('Select a row to update the plan.', 'اختر صفاً لتحديث الخطة.')}</p>
              <a className="current-plan" href="#balance">
                {tr('View balance', 'عرض الميزان')} · {n(r.used)} {yr} ↑
              </a>
              {tab === 0 && r.check && (
                <Link href="/proof" className="source" data-testid="test-sizing">
                  {tr('Test sizing on later weather', 'اختبر السعة بطقس السنوات اللاحقة')}{' '}
                  <ArrowRight size={14} />
                </Link>
              )}
            </div>
            <div className="choices">
              <div className="choice">
                <b>{tab === 0 ? tr('Size', 'السعة') : tr('Start', 'البدء')}</b>
                <b>{tr('AC reused', 'مياه التكييف')}</b>
                <b>{yr}</b>
              </div>
              {rows.map(({ v, used }) => (
                <button
                  key={v}
                  data-testid={(tab === 0 ? 'size-' : 'time-') + v}
                  className="choice"
                  aria-pressed={chosen === v}
                  onClick={() => change(tab === 0 ? { tank: v } : { start: v })}
                >
                  <span>
                    <bdi>{format(v)}</bdi>
                  </span>
                  <em>
                    <i style={{ width: (100 * used) / Math.max(1, ...rows.map((x) => x.used)) + '%' }} />
                  </em>
                  <b>{n(used)}</b>
                  {chosen === v && <Check size={14} />}
                </button>
              ))}
            </div>
          </div>
        ) : tab === 2 ? (
          <Trends r={r} p={settled} />
        ) : tab === 3 ? (
          <QuoteCheck r={r} />
        ) : (
          <Suspense
            fallback={
              <p className="hint" role="status">
                {tr('Loading examples…', 'جارٍ تحميل الأمثلة…')}
              </p>
            }
          >
            <PlanExamples
              current={r}
              plan={settled}
              onCost={() => {
                setTab(3)
                focusPlan('options')
              }}
            />
          </Suspense>
        )}
        {tab < 2 && <DirectComparison r={r} p={settled} pending={pending} />}
      </section>
      <section className="surface verify">
        <div>
          <h2>
            <ClipboardCheck size={22} />
            {tr('Check savings at the well', 'تحقّق من الوفر عند البئر')}
          </h2>
          <p>
            {tr(
              'Before reuse, have a qualified operator check water quality, plumbing separation and local rules. For non-drinking landscape irrigation only.',
              'قبل الاستخدام اطلب من مختص فحص الجودة وفصل الأنابيب والمتطلبات المحلية. لري المسطحات الخضراء فقط، وليس للشرب.',
            )}
          </p>
        </div>
        <Link href="/field" className="action">
          {tr('Log meter readings', 'سجّل القراءات')}
          <ArrowRight size={16} />
        </Link>
      </section>
    </>
  )
}

export default function Reuse() {
  const { p, record, tr, site, change } = usePlan()
  const [tab, setTab] = useState(0)
  const fresh = useModel(record.id, p, false)
  const [last, keep] = useState({ r: fresh, p, site })
  // Retain the previous layout while the worker is busy so controls keep their focus.
  if (fresh !== undefined && (fresh !== last.r || site !== last.site)) keep({ r: fresh, p, site })
  const pending = fresh === undefined
  const r = pending ? last.r : fresh
  const settled = pending ? last.p : p
  return (
    <div className="planner">
      <StartPlan
        result={fresh}
        compare={() => {
          setTab(4)
          requestAnimationFrame(() => focusPlan('options'))
        }}
      />
      <div className="workbench">
        <Inputs result={fresh} />
        <section
          id="balance"
          tabIndex={-1}
          className="surface results"
          aria-live="polite"
          aria-busy={fresh === undefined}
        >
          {r === null ? (
            <button className="action" onClick={() => window.location.reload()}>
              {tr('Couldn’t load weather. Retry', 'تعذّر تحميل الطقس. أعد المحاولة')}
            </button>
          ) : r === undefined ? (
            <p>{tr('Calculating hourly balance…', 'جارٍ حساب الميزان الساعي…')}</p>
          ) : (
            <Summary
              r={r}
              p={settled}
              site={pending ? last.site : site}
              checkCost={() => {
                change({ tankOnly: true })
                setTab(3)
                requestAnimationFrame(() => {
                  const el = document.getElementById('options')
                  el?.focus({ preventScroll: true })
                  el?.scrollIntoView({ block: 'start' })
                })
              }}
            />
          )}
        </section>
      </div>
      {r && fresh && <PrintPlan result={r} />}
      {r && (
        <div className="analysis" aria-busy={pending}>
          <Options r={r} settled={settled} pending={pending} tab={tab} setTab={setTab} />
        </div>
      )}
    </div>
  )
}

// A stable one-page handout independent of open panels and selected comparison.
function PrintPlan({ result: r }: { result: Analysis }) {
  const { n, tr, site, lang, yr, p, L, percent } = usePlan()
  const { normal, lower, quote, upkeep, upgrade, hour, price, purchased } = budget(r, p)
  const windowText = (hour: number, length: number) =>
    length === 24
      ? tr('All day', 'طوال اليوم')
      : clock(hour) + ' – ' + clock(hour + length) + ' (' + length + tr(' h)', ' س)')
  return (
    <article className="print-plan">
      <p>Thamad · {tr('Non-potable irrigation estimate', 'تقدير مياه الري غير المخصّصة للشرب')}</p>
      <h1>{site.name[lang]}</h1>
      <p>
        {tr('Watering', 'الري')} · <bdi dir="ltr">{windowText(p.start, p.duration)}</bdi> · {n(p.demand, 2)}{' '}
        {tr('L/day', 'لتر/يوم')} · {tr('Tank', 'الخزان')} {n(p.tank, 2)} {L}
      </p>
      <p>
        {tr('AC', 'المكيّف')} · <bdi dir="ltr">{windowText(p.acStart, p.acHours)}</bdi> ·{' '}
        {p.measured ? (
          tr('Fixed collection', 'جمع ثابت') + ' ' + n(p.drain, 2) + ' ' + tr('L/day', 'لتر/يوم')
        ) : (
          <>
            <bdi dir="ltr">
              {n(p.flow, 2)} m³/h · {p.recovery}% · ERA5 2010–2025
            </bdi>
          </>
        )}
      </p>
      <h2>{tr('Potential annual water balance', 'ميزان المياه السنوي المحتمل')}</h2>
      <table>
        <thead>
          <tr>
            {[
              tr('AC reused', 'مياه التكييف'),
              purchased ? tr('Purchased', 'المشتراة') : tr('Well', 'البئر'),
              tr('Overflow', 'الفائض'),
              tr('Replaced', 'التوفير'),
            ].map((x) => (
              <th key={x}>{x}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              {n(r.used)} {yr}
            </td>
            <td>
              {n(r.total.well * r.annual)} {yr}
            </td>
            <td>
              {n(r.total.spill * r.annual)} {yr}
            </td>
            <td>
              <bdi dir="ltr">{percent(100 * r.coverage)}</bdi>
            </td>
          </tr>
        </tbody>
      </table>
      <h2>{tr('Daily averages by month (L)', 'المعدلات اليومية حسب الشهر (لتر)')}</h2>
      <table>
        <thead>
          <tr>
            {[
              tr('Month', 'الشهر'),
              tr('Collected', 'المجمّع'),
              tr('Reused', 'مياه التكييف'),
              purchased ? tr('Purchased', 'المشتراة') : tr('Well', 'البئر'),
              tr('Overflow', 'الفائض'),
            ].map((x) => (
              <th key={x}>{x}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {r.months.map((m, i) => (
            <tr key={i}>
              <th>{new Date(2025, i, 1).toLocaleString(lang, { month: 'short' })}</th>
              {[m.captured, m.used, m.well, m.spill].map((v, j) => (
                <td key={j}>{n(v / m.days, 1)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p>
        {tr('Without storage', 'دون خزان')} · {n(r.tanks[0].used)} {yr} ·{' '}
        {tr('If collection drops 25%', 'إذا انخفض الجمع 25٪')} · {n(r.lower)} {yr}
      </p>
      {price > 0 && (
        <>
          <p>
            {upgrade ? (
              <>
                {tr('Tank vs direct reuse at', 'الخزان مقابل الاستخدام المباشر الساعة')}{' '}
                <bdi dir="ltr">{clock(hour)}</bdi>
              </>
            ) : (
              tr('Whole system', 'النظام الكامل')
            )}{' '}
            · {costLabel(p.costSource, tr)} {purchased && p.costSource !== 'bill' && ' (TAQA 2025)'} ·{' '}
            {n(price, p.costSource === 'pump' ? 4 : 2)} AED/m³ · {tr('Quote', 'العرض')} {n(quote, 2)} AED ·{' '}
            {tr('Upkeep', 'الصيانة')} {n(upkeep, 2)} AED/{tr('year', 'سنة')}
          </p>
          <p>
            {tr('Annual costs', 'التكلفة السنوية')}{' '}
            <bdi dir="ltr">
              {n(normal.before, 2)} → {n(normal.after, 2)} AED
            </bdi>{' '}
            · {tr('Budget limit', 'حد الميزانية')} ({p.horizon} {tr('years', 'سنوات')}) {n(normal.limit, 2)} AED
            · {tr('25% less collection', 'مع انخفاض الجمع 25٪')} {n(lower.limit, 2)} AED ·{' '}
            {tr('Net value', 'صافي القيمة')} {n(normal.net, 2)} AED/{tr('year', 'سنة')}{' '}
            {quote > 0 &&
              (normal.payback !== null
                ? ' · ' +
                  tr('Simple payback', 'مدة الاسترداد') +
                  ' ' +
                  n(normal.payback, 2) +
                  ' ' +
                  tr('years', 'سنوات')
                : ' · ' + tr('No payback', 'لا استرداد'))}
          </p>
        </>
      )}
      <p>
        {tr(
          purchased
            ? 'Purchased water scenario only. No well savings or resale revenue included. Verify bill rates, water quality and local requirements.'
            : 'Modelled scenario. Meter AC water and well draw on comparable days. No resale revenue included. Check quality and local requirements.',
          purchased
            ? 'سيناريو المياه المشتراة فقط دون احتساب وفر البئر أو إيرادات بيع الفائض. تحقق من التعرفة والجودة والشروط المحلية.'
            : 'تقدير نمذجي دون إيرادات بيع. قِس مياه المكيّف والبئر في أيام متماثلة وتحقّق من الجودة والشروط المحلية.',
        )}
      </p>
    </article>
  )
}
