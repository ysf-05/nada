import { useState } from 'react'
import { Calculator, ChevronDown } from 'lucide-react'
import { usePlan } from '@/lib/planner'
import { lineDelivery } from '@/model/line'

export default function LineEstimate() {
  const { p, change, tr, n } = usePlan()
  const [mode, setMode] = useState<'area' | 'drip' | null>(null)
  const [quantity, setQuantity] = useState('')
  const [rate, setRate] = useState('')
  function choose(next: typeof mode) {
    setMode(next)
    setQuantity('')
    setRate('')
  }
  const drip = mode === 'drip'
  const value = mode ? lineDelivery(mode, Number(quantity), Number(rate), p.duration) : null
  const unit = tr('L/day', 'لتر/يوم')
  return (
    <div className="line-estimate">
      <button
        type="button"
        className="line-toggle"
        data-testid="line-helper"
        aria-expanded={!!mode}
        onClick={() => choose(mode ? null : 'area')}
      >
        <Calculator size={15} />
        {tr('Don’t know your daily litres?', 'لا تعرف كمية الريّ اليومية؟')} <ChevronDown size={15} />
      </button>
      {mode && (
        <div className="line-tool">
          <div className="switcher">
            <button
              data-testid="line-area"
              aria-pressed={!drip}
              onClick={() => {
                if (drip) choose('area')
              }}
            >
              {tr('Irrigated area', 'المساحة المروية')}
            </button>
            <button
              data-testid="line-drip"
              aria-pressed={drip}
              onClick={() => {
                if (!drip) choose('drip')
              }}
            >
              {tr('Drip emitters', 'النقّاطات')}
            </button>
          </div>
          <p className="hint">
            {drip
              ? tr(
                  'Count identical emitters on this line. We use the watering duration above.',
                  'احسب النقّاطات المتماثلة على هذا الخط. نستخدم مدة الريّ المحددة أعلاه.',
                )
              : tr(
                  'Use only the area served by this line and the actual daily depth applied. One millimetre over one square metre is one litre.',
                  'استخدم مساحة هذا الخط فقط وعمق مياه الريّ الفعلي يومياً. كل مليمتر على متر مربع يعادل لتراً واحداً.',
                )}
          </p>
          <div className="fields">
            <label>
              {drip ? tr('Emitters', 'عدد النقّاطات') : tr('Area (m²)', 'المساحة (م²)')}
              <input
                type="number"
                step={drip ? 1 : 'any'}
                min="0"
                inputMode={drip ? 'numeric' : 'decimal'}
                data-testid="line-quantity"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
              />
            </label>
            <label>
              {drip
                ? tr('Each (L/hour)', 'تدفق النقّاطة (لتر/ساعة)')
                : tr('Applied (mm/day)', 'العمق (مم/يوم)')}
              <input
                type="number"
                min="0"
                step="any"
                inputMode="decimal"
                data-testid="line-rate"
                value={rate}
                onChange={(e) => setRate(e.target.value)}
              />
            </label>
          </div>
          <p className="hint" role="status">
            {value === null ? (
              quantity && rate ? (
                tr(
                  'Check the inputs. Use 1–1,000,000 L/day and whole emitter counts.',
                  'تحقق من القيم. استخدم عدداً صحيحاً للنقّاطات ومن 1 إلى 1,000,000 لتر/يوم.',
                )
              ) : drip ? (
                tr('Example · 25 emitters at 2 L/hour each', 'مثال · 25 نقّاطة بمعدل لترين في الساعة لكل منها')
              ) : (
                tr('Example · 20 m² × 5 mm/day = 100 L/day', 'مثال · 20 م² × 5 مم/يوم = 100 لتر/يوم')
              )
            ) : (
              <bdi dir="ltr">
                {quantity} × {rate}
                {drip ? ' × ' + p.duration + ' h' : ''} = {n(value, Number.isInteger(value) ? 0 : 2)} {unit}
              </bdi>
            )}
          </p>
          <p className="hint">
            {tr(
              'Approximate delivery only. Confirm with a meter. Crop requirements need a local assessment.',
              'تقدير للكمية الواصلة فقط. تحقّق بالعدّاد. تحديد احتياجات المحاصيل يتطلّب تقييماً محلياً.',
            )}
          </p>
          <button
            className="action"
            disabled={value === null}
            data-testid="line-apply"
            onClick={() => {
              if (value === null) return
              change({ demand: value })
              choose(null)
              document.getElementById('setup')?.focus()
            }}
          >
            {tr('Use this daily volume', 'اعتمد الكمية اليومية')}
          </button>
        </div>
      )}
    </div>
  )
}
