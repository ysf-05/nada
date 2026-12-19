import { CircleCheck, CircleAlert, Calculator } from 'lucide-react'
import { clock, usePlan } from '@/lib/planner'
import { limits, type Analysis } from '@/model/hourly'
import { budget } from '@/model/budget'
import {
  costSources,
  costLabel,
  tariffLink,
  licensingLink,
  utilityRates,
  type CostSource,
} from '@/model/tariffs'
import { Payback, PaybackExample } from './Payback'
import SurplusEstimate from './SurplusEstimate'
import NumberField from './NumberField'
import './quote.css'

export default function QuoteCheck({ r }: { r: Analysis }) {
  const { p, change, n, tr, lang, yr } = usePlan()
  const calculation = budget(r, p)
  const { upgrade, hour, quote, normal, lower, price, purchased } = calculation
  const larger = r.tanks.find((t) => t.tank > p.tank)
  const money = tr('AED', 'درهم')
  const rate = tr('AED/m³', 'درهم/م³')
  const cash = (
    id: 'price' | 'pumpKwh' | 'billRate' | 'powerFils' | 'cost' | 'upkeep' | 'tankCost' | 'tankUpkeep',
    label: string,
  ) => (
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
            'There is no reduction in water use from the original source.',
            'لا يوجد انخفاض في استهلاك المياه من المصدر الأصلي.',
          )
      : !price
        ? p.costSource === 'pump'
          ? tr(
              'Enter the pump energy per cubic metre and the electricity rate on your bill.',
              'أدخل استهلاك المضخة لكل متر مكعب وسعر الكهرباء في فاتورتك.',
            )
          : tr('Enter the cost you avoid per cubic metre.', 'أدخل التكلفة التي توفرها لكل متر مكعب.')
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
          {tr('When will the savings cover the cost?', 'متى يغطي الوفر التكلفة؟')}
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
      <p className="hint">
        {upgrade
          ? tr(
              'Already using AC water directly? Compare only what a tank adds. Enter the extra quote and yearly upkeep.',
              'إذا كنت تستخدم مياه المكيّف مباشرةً، فقارن فقط ما يضيفه الخزان. أدخل تكلفة الإضافة وصيانتها السنوية.',
            )
          : tr(
              'Starting from scratch? Enter what a cubic metre costs you, the full installation quote and annual upkeep.',
              'إذا بدأت من الصفر، فأدخل تكلفة المتر المكعب لديك وعرض التركيب الكامل والصيانة السنوية.',
            )}{' '}
        {tr(
          'The payback goal is how long you are willing to wait to recover that investment.',
          'هدف الاسترداد هو المدة التي تقبل انتظارها لاسترداد استثمارك.',
        )}
      </p>
      <PaybackExample r={r} />
      <div className="rate-selector fields">
        <label>
          {tr('Cost basis', 'أساس حساب التكلفة')}
          <select
            data-testid="cost-source"
            value={p.costSource}
            onChange={(e) => change({ costSource: e.target.value as CostSource })}
          >
            {costSources.map((s) => (
              <option key={s} value={s}>
                {costLabel(s, tr)}
                {s === 'farm' || s === 'commercial' || s === 'recycled'
                  ? ' · ' + n(utilityRates[s], 2) + ' ' + rate
                  : ''}
              </option>
            ))}
          </select>
        </label>
        <p className="hint">
          {purchased
            ? tr(
                'Bill comparison only. Use this if AC water replaces purchased water. No well savings are added.',
                'لمقارنة الفاتورة فقط عند استبدال مياه مشتراة بمياه المكيّف. لا يُضاف أي وفر من البئر.',
              )
            : tr(
                'For a private well, use the cost of pumping. Farm water tariffs apply to water bought from the utility.',
                'للبئر الخاصة، استخدم تكلفة الضخ. تسري تعرفة مياه المزارع على المياه المشتراة من شركة التوزيع.',
              )}{' '}
          <a href={tariffLink(lang)} target="_blank" rel="noopener noreferrer">
            {tr('TAQA rates · 2025', 'تعرفة طاقة · 2025')} ↗
          </a>
        </p>
      </div>
      <div className="quote-baseline">
        <div>
          <strong data-testid="budget-volume">
            <bdi dir="ltr">{n(normal.volume, 3)}</bdi> {tr('m³/year', 'م³/سنة')}
          </strong>
          <p className="hint">
            {purchased
              ? upgrade
                ? tr(
                    'Extra purchased water avoided vs direct reuse. Use the extra storage quote only.',
                    'الوفر الإضافي في المياه المشتراة مقارنة بالاستخدام المباشر. أدخل تكلفة التخزين الإضافية فقط.',
                  )
                : tr(
                    'Purchased water replaced by AC reuse. Include the full installation cost.',
                    'المياه المشتراة التي تحلّ محلها مياه المكيّف. أدخل تكلفة التركيب كاملة.',
                  )
              : upgrade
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
      {p.costSource === 'pump' && (
        <div className="fields">
          {cash('pumpKwh', tr('Pump energy (kWh/m³)', 'استهلاك المضخة (ك.و.س/م³)'))}
          {cash('powerFils', tr('Electricity (fils/kWh)', 'الكهرباء (فلس/ك.و.س)'))}
        </div>
      )}
      <div className="fields cash">
        {p.costSource === 'well' ? (
          cash('price', tr('Avoided cost (AED/m³)', 'التكلفة المتجنبة (درهم/م³)'))
        ) : p.costSource === 'bill' ? (
          cash('billRate', tr('My water rate (AED/m³)', 'سعر المياه في فاتورتي (درهم/م³)'))
        ) : (
          <div className="unit-price">
            {tr('Avoided cost', 'التكلفة المتجنبة')}
            <bdi data-testid="unit-price">
              {n(price, p.costSource === 'pump' ? 4 : 2)} {rate}
            </bdi>
          </div>
        )}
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
        {price > 0 && (
          <>
            {quote > 0 && <Payback calculation={calculation} />}
            <div className="cost-pair">
              <div>
                {upgrade
                  ? tr('Direct reuse / year', 'استخدام مباشر سنوياً')
                  : tr('Without AC reuse / year', 'دون مياه التكييف سنوياً')}
                <bdi data-testid="before-cost">
                  {n(normal.before, 2)} {money}
                </bdi>
              </div>
              <div>
                {upgrade
                  ? tr('With storage / year', 'مع التخزين سنوياً')
                  : tr('With AC reuse / year', 'مع مياه التكييف سنوياً')}
                <bdi data-testid="after-cost">
                  {n(normal.after, 2)} {money}
                </bdi>
              </div>
            </div>
            <p className="hint">
              {tr(
                'The proposed option includes the upkeep entered above. Installation is separate.',
                'يشمل الخيار المقترح الصيانة المدخلة أعلاه. تكلفة التركيب منفصلة.',
              )}
            </p>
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
        {(price > 0 || threshold !== null) && (
          <div className="quote-stats">
            {price > 0 && (
              <span>
                {tr('Gross per year', 'الوفر السنوي الإجمالي')}{' '}
                <bdi data-testid="gross">
                  {n(normal.gross, 2)} {money}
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
            {price > 0 && (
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
        {p.costSource === 'pump' &&
          tr(
            'Agricultural electricity starts at the 2025 reference of 4.5 fils/kWh. Enter your actual rate. ',
            'القيمة الأولية لكهرباء المزارع هي تعرفة 2025 البالغة 4.5 فلس لكل كيلوواط ساعة. أدخل تعرفة فاتورتك. ',
          )}
        {purchased &&
          tr(
            'Check your current bill. Commercial farms use the commercial category. ',
            'تحقق من فاتورتك الحالية. تخضع المزارع التجارية للتعرفة التجارية. ',
          )}
        {tr(
          'Include treatment and maintenance. Costs are held constant without financing or discounting.',
          'أدرج تكلفة المعالجة والصيانة. يفترض الحساب ثبات التكاليف دون تمويل أو خصم.',
        )}
      </p>
      <details className="overflow-note">
        <summary data-testid="surplus">
          {tr('What could surplus water earn?', 'كم قد يدرّ بيع فائض المياه؟')}{' '}
          <bdi>
            {n(r.total.spill * r.annual)} {yr}
          </bdi>
        </summary>
        <SurplusEstimate overflow={r.total.spill * r.annual} />
        <p className="hint">
          {tr(
            'For non-drinking uses only. Confirm source approval, water quality, licensing and transport with Abu Dhabi DoE before any sale. Keep separate from public networks.',
            'للاستخدامات غير المخصصة للشرب فقط. تحقّق مع دائرة الطاقة في أبوظبي من اعتماد المصدر وجودة المياه والتراخيص وشروط النقل قبل أي بيع. افصل النظام عن الشبكات العامة.',
          )}{' '}
          <a href={licensingLink} target="_blank" rel="noopener noreferrer">
            {tr('DoE licensing', 'تراخيص دائرة الطاقة')} ↗
          </a>
        </p>
        {larger && r.total.spill > 0 && (
          <p className="hint">
            {tr('On site, the next tank size tested', 'في الموقع، السعة الأكبر التالية التي اختُبرت')}{' '}
            <bdi>
              ({n(larger.tank, Number.isInteger(larger.tank) ? 0 : 2)} {tr('L', 'لتر')})
            </bdi>{' '}
            {tr('could reuse an additional', 'قد تتيح إعادة استخدام كمية إضافية قدرها')}{' '}
            <bdi>
              {n(Math.max(0, larger.used - r.used))} {yr}
            </bdi>
            .
          </p>
        )}
      </details>
    </div>
  )
}
