import { CircleCheck, CircleAlert, Calculator } from 'lucide-react'
import { clock, usePlan } from '@/lib/planner'
import { limits, type Analysis } from '@/model/hourly'
import { budget } from '@/model/budget'
import NumberField from './NumberField'
import './quote.css'

export default function QuoteCheck({ r }: { r: Analysis }) {
  const { p, change, n, tr } = usePlan()
  const { upgrade, hour, quote, normal, lower } = budget(r, p)
  const money = tr('AED', 'درهم')
  const rate = tr('AED/m³', 'درهم/م³')
  const cash = (id: 'price' | 'cost' | 'upkeep' | 'tankCost' | 'tankUpkeep', label: string) => (
    <NumberField
      key={id}
      id={id}
      label={label}
      value={p[id]}
      max={limits[id][1]}
      onChange={(v) => change({ [id]: v })}
    />
  )
  const scale = Math.max(quote, normal.limit, lower.limit, 1)
  const amount = (x: number) => (x > 0 && x < 0.01 ? '<0.01' : n(x, 2))
  const bar = (label: string, value: number, key: string) => (
    <div className="quote-row" key={key}>
      <span>{label}</span>
      <div aria-hidden>
        <i style={{ width: (100 * value) / scale + '%' }} />
      </div>
      <bdi data-testid={'budget-' + key}>
        {amount(value)} {money}
      </bdi>
    </div>
  )
  const threshold = normal.breakEven
  const pass = normal.fits && lower.fits
  const Status = pass ? CircleCheck : CircleAlert
  const verdict =
    normal.volume <= 0
      ? upgrade
        ? tr(
            'This tank plan saves no extra water over direct reuse.',
            'لا توفر خطة الخزان مياهاً إضافية مقارنة بالاستخدام المباشر.',
          )
        : tr(
            'There is no pumping reduction to pay for installation.',
            'لا يوجد وفر في الضخ لتغطية تكلفة التركيب.',
          )
      : !p.price
        ? tr(
            'Enter the cost you avoid by pumping one less cubic metre.',
            'أدخل ما توفره عند تقليل الضخ بمقدار متر مكعب واحد.',
          )
        : normal.net <= 0
          ? tr('Annual savings do not cover upkeep.', 'التوفير السنوي لا يغطي الصيانة.')
          : !quote
            ? tr('Enter a quote to check the payback period.', 'أدخل عرض السعر للتحقق من مدة الاسترداد.')
            : pass
              ? tr('The quote fits both scenarios.', 'عرض السعر ضمن الميزانية في الحالتين.')
              : normal.fits
                ? tr(
                    'The quote fits only if collection holds up.',
                    'يناسب العرض التقدير الأساسي فقط ولا يناسب انخفاض الجمع.',
                  )
                : tr(
                    'This quote takes longer to recover than your target.',
                    'يتجاوز استرداد تكلفة العرض المدة المحددة.',
                  )
  return (
    <div className="quote-check">
      <div className="quote-top">
        <h3>
          <Calculator size={18} />
          {tr('What installation cost can you recover?', 'ما ميزانية التركيب المناسبة؟')}
        </h3>
        {p.tank > 0 && (
          <div className="switcher">
            <button
              data-testid="whole-cost"
              aria-pressed={!upgrade}
              onClick={() => change({ tankOnly: false })}
            >
              {tr('Whole system', 'النظام الكامل')}
            </button>
            <button data-testid="tank-cost" aria-pressed={upgrade} onClick={() => change({ tankOnly: true })}>
              {tr('Tank upgrade', 'إضافة خزان')}
            </button>
          </div>
        )}
      </div>
      <div className="quote-baseline">
        <div>
          <strong data-testid="budget-volume">
            <bdi dir="ltr">{n(normal.volume, 3)}</bdi> {tr('m³/year', 'م³/سنة')}
          </strong>
          <p className="hint">
            {upgrade
              ? tr(
                  'Extra pumping avoided vs direct reuse. Enter only the extra cost of adding storage.',
                  'الوفر الإضافي في الضخ مقارنة بالاستخدام المباشر. أدخل فقط التكلفة الإضافية للتخزين.',
                )
              : tr(
                  'Pumping avoided vs well water alone. Include the full installed cost and annual upkeep.',
                  'الوفر في الضخ مقارنة بالاعتماد على البئر وحدها. أدخل تكلفة التركيب الكاملة والصيانة السنوية.',
                )}
          </p>
        </div>
        <div className="fields">
          {upgrade && (
            <label>
              {tr('No-tank start', 'بدء الري دون خزان')}
              <select
                data-testid="budget-hour"
                value={p.directHour}
                onChange={(e) => change({ directHour: +e.target.value })}
              >
                <option value={-1}>
                  {tr('Best', 'الأفضل')} · {clock(r.direct.best)}
                </option>
                {r.direct.used.map((_, i) => (
                  <option value={i} key={i}>
                    {clock(i)}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label>
            {tr('Payback goal (years)', 'هدف الاسترداد (سنوات)')}
            <select
              dir="ltr"
              data-testid="budget-years"
              value={p.horizon}
              onChange={(e) => change({ horizon: +e.target.value })}
            >
              {Array.from({ length: 20 }, (_, i) => (
                <option key={i}>{i + 1}</option>
              ))}
            </select>
          </label>
        </div>
      </div>
      <div className="fields cash">
        {cash('price', tr('Avoided cost (AED/m³)', 'التكلفة المتجنبة (درهم/م³)'))}
        {upgrade
          ? cash('tankCost', tr('Extra quote (AED)', 'التكلفة الإضافية (درهم)'))
          : cash('cost', tr('Installation (AED)', 'التركيب (درهم)'))}
        {upgrade
          ? cash('tankUpkeep', tr('Extra upkeep (AED/year)', 'الصيانة الإضافية (درهم/سنة)'))
          : cash('upkeep', tr('Upkeep (AED/year)', 'الصيانة (درهم/سنة)'))}
      </div>
      <div className="quote-output" role="status">
        <p className="quote-verdict" data-testid="budget-verdict">
          <Status size={18} />
          {verdict}
        </p>
        {p.price > 0 && (
          <>
            <div className="quote-bars">
              {bar(tr('Budget limit', 'حد الميزانية'), normal.limit, 'normal')}
              {bar(tr('If collection drops 25%', 'إذا انخفض الجمع 25٪'), lower.limit, 'lower')}
              {quote > 0 && bar(tr('Your quote', 'عرض السعر'), quote, 'quote')}
            </div>
            <p className="hint">
              {tr(
                'Each budget limit is the most you could spend and recover within your chosen period.',
                'كل حد هو أقصى مبلغ يمكن إنفاقه واسترداده خلال المدة المختارة.',
              )}
            </p>
          </>
        )}
        {(normal.payback !== null || threshold !== null) && (
          <div className="quote-stats">
            {normal.payback !== null && (
              <span>
                {tr('Simple payback', 'مدة الاسترداد')}{' '}
                <bdi>
                  {amount(normal.payback)} {tr('years', 'سنوات')}
                </bdi>
              </span>
            )}
            {threshold !== null && (
              <span>
                {tr('Required avoided cost', 'التكلفة المتجنبة المطلوبة')}{' '}
                <bdi data-testid="budget-rate">
                  {amount(threshold)} {rate}
                </bdi>
              </span>
            )}
            {p.price > 0 && (
              <span>
                {tr('Net per year', 'صافي السنة')}{' '}
                <bdi>
                  {n(normal.net, 2)} {money}
                </bdi>
              </span>
            )}
          </div>
        )}
      </div>
      <p className="hint">
        {upgrade && (
          <>
            {tr('Check that watering at', 'تحقق من ملاءمة الري الساعة')} <bdi dir="ltr">{clock(hour)}</bdi>{' '}
            {tr('is practical.', 'لظروف الموقع.')}{' '}
          </>
        )}
        {tr(
          'Use the pump’s kWh/m³ × AED/kWh for electricity. Include treatment and maintenance in your costs. Prices stay fixed, with no financing or discounting.',
          'لتكلفة الكهرباء، اضرب استهلاك المضخة لكل متر مكعب في سعر الكيلوواط ساعة. أدرج تكلفة المعالجة والصيانة. يفترض الحساب ثبات الأسعار دون تمويل أو خصم.',
        )}
      </p>
    </div>
  )
}
