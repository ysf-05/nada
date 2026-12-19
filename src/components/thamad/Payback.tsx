import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { usePlan } from '@/lib/planner'
import { budget } from '@/model/budget'
import type { Analysis } from '@/model/hourly'

type Calculation = ReturnType<typeof budget>
export function Payback({ calculation, example = false }: { calculation: Calculation; example?: boolean }) {
  const { p, tr, n } = usePlan()
  const { normal, lower, quote } = calculation
  const money = tr('AED', 'درهم')
  const years = tr('years', 'سنة')
  const span = example ? 5 : p.horizon
  const key = example ? 'walkthrough' : 'payback'
  function duration(v: number | null) {
    if (v === null) return tr('No payback', 'لا تُستردّ التكلفة')
    return (
      <>
        <bdi dir="ltr">{v < 0.01 ? '<0.01' : n(v, 2)}</bdi> {years}
      </>
    )
  }
  function outcome(v: number) {
    return (
      <>
        {v < 0 ? tr('Short by', 'عجز') : v > 0 ? tr('Ahead by', 'فائض') : tr('Break-even', 'تعادل')}{' '}
        {v !== 0 && (
          <bdi>
            {n(Math.abs(v), 2)} {money}
          </bdi>
        )}
      </>
    )
  }
  return (
    <div className="recovery" data-testid={key}>
      <div className="recovery-head">
        <h3>{tr('Simple payback', 'مدة الاسترداد')}</h3>
        <span>
          {tr('Balance at year', 'الرصيد بنهاية السنة')} {span}
        </span>
      </div>
      {(
        [
          ['base', tr('Modelled collection', 'الجمع المقدّر'), normal],
          ['low', tr('25% less collected', 'انخفاض الجمع 25٪'), lower],
        ] as const
      ).map(([id, label, row]) => (
        <div className="recovery-case" key={id}>
          <div>
            <span>{label}</span>
            <strong data-testid={key + '-' + id}>{duration(row.payback)}</strong>
          </div>
          <div aria-hidden className="recovery-progress">
            <i style={{ width: Math.min(100, (100 * row.limit) / quote) + '%' }} />
          </div>
          <span data-testid={key + '-balance-' + id}>{outcome(row.balanceAtGoal)}</span>
        </div>
      ))}
      <p className="hint">
        {normal.payback === null ? (
          tr(
            'There is no positive annual saving after upkeep to repay the investment.',
            'يجب أن يتجاوز الوفر السنوي مصروفات التشغيل والصيانة لاسترداد التكلفة الأولية.',
          )
        ) : (
          <>
            {tr(
              'Upfront cost divided by yearly savings after upkeep',
              'التكلفة الأولية مقسومة على الوفر السنوي بعد الصيانة',
            )}{' '}
            ·{' '}
            <bdi dir="ltr">
              {n(quote, quote < 0.01 ? 6 : 2)} ÷ {n(normal.net, normal.net < 0.01 ? 6 : 2)} ≈{' '}
              {normal.payback < 0.01 ? '<0.01' : n(normal.payback, 2)}
            </bdi>{' '}
            {years}.
          </>
        )}
      </p>
    </div>
  )
}

// The example is intentionally independent of quotes and bills stored on this device.
export function PaybackExample({ r }: { r: Analysis }) {
  const { tr, n, p } = usePlan()
  const [quote, set] = useState(400)
  const calc = budget(r, {
    ...p,
    price: 8,
    costSource: 'well',
    horizon: 5,
    cost: quote,
    tankCost: quote,
    upkeep: 0,
    tankUpkeep: 0,
  })
  return (
    <details className="finance-guide">
      <summary data-testid="try-payback">
        {tr('Try a payback example', 'جرّب مثالاً على استرداد التكلفة')}
        <ChevronDown size={16} />
      </summary>
      <div>
        <p className="hint">
          {calc.upgrade
            ? tr(
                'This example compares the tank with direct reuse at the selected no-tank time.',
                'يقارن هذا المثال الخزان بالاستخدام المباشر في الموعد المحدد دون خزان.',
              )
            : tr(
                'This example compares the entire system with pumping all the water from the well.',
                'يقارن هذا المثال النظام الكامل بضخ كل المياه من البئر.',
              )}{' '}
          {tr(
            'It uses your water volumes with hypothetical costs. Your entries stay unchanged.',
            'يستخدم كميات خطتك وتكاليف افتراضية، ولا يغيّر بياناتك.',
          )}
        </p>
        <div className="example-price">
          <span>
            {tr('Pumping cost', 'تكلفة الضخ')} <bdi>8 {tr('AED/m³', 'درهم/م³')}</bdi>
          </span>
          <span>
            {tr('Upkeep', 'الصيانة')} <bdi>0 {tr('AED/year', 'درهم/سنة')}</bdi>
          </span>
          <span>
            {tr('Annual savings', 'الوفر السنوي')}{' '}
            <bdi>
              {n(calc.normal.net, 2)} {tr('AED', 'درهم')}
            </bdi>
          </span>
        </div>
        <label>
          {calc.upgrade
            ? tr('Example tank quote (AED)', 'تكلفة الخزان الافتراضية (درهم)')
            : tr('Example installation quote (AED)', 'تكلفة التركيب الافتراضية (درهم)')}
          <bdi>{n(quote)}</bdi>
          <input
            type="range"
            data-testid="example-quote"
            min={50}
            max={1000}
            step={25}
            value={quote}
            onChange={(e) => set(e.target.valueAsNumber)}
          />
        </label>
        <Payback calculation={calc} example />
      </div>
    </details>
  )
}
