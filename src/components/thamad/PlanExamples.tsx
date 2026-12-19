import { ArrowUp, ChevronRight, Sprout } from 'lucide-react'
import { useModel, usePlan } from '@/lib/planner'
import { baseline, type Analysis, type Plan } from '@/model/hourly'
import { focusPlan } from './focusPlan'

export default function PlanExamples({
  current,
  plan,
  onCost,
}: {
  current: Analysis
  plan: Plan
  onCost: () => void
}) {
  const { n, tr, lang, climate, record } = usePlan()
  // Fixed examples run in the normal weather worker only while the comparison is open.
  const standard = useModel(record.id, baseline, false)
  const daytime = useModel(record.id, { ...baseline, acStart: 8, acHours: 10 }, false)
  const doubleLine = useModel(record.id, { ...baseline, demand: 200 }, false)
  const rows = [
    { name: tr('Reference', 'المثال الأساسي'), demand: 100, result: standard },
    { name: tr('No tank', 'بدون خزان'), demand: 100, result: standard, direct: true },
    { name: tr('AC 8am–6pm', 'التبريد نهاراً'), demand: 100, result: daytime },
    { name: tr('Twice the demand', 'ضعف الاستهلاك'), demand: 200, result: doubleLine },
    { name: tr('Your settings', 'إعداداتك'), demand: plan.demand, result: current },
  ]
  const lit = (v: number) => n(v, v > 0 && v < 0.05 ? 2 : 1)
  return (
    <div className="examples">
      <h3>
        <Sprout size={18} />
        {tr('What changes how much you pump?', 'ما الذي يغيّر كمية الضخ؟')}
      </h3>
      <p className="hint">
        {tr('These examples use', 'تعتمد هذه الأمثلة على طقس')} {climate.name[lang]}{' '}
        {tr(
          'weather. Only one setting changes from the reference in each example. Your settings stay untouched.',
          'وتغيّر عاملاً واحداً في كل مرة مقارنة بالمثال الأساسي. تبقى إعداداتك كما هي.',
        )}
      </p>
      <div className="example-key">
        <div>
          <strong>{tr('100 L of irrigation each day', '100 لتر للريّ يومياً')}</strong>
          <p>
            {tr(
              '25 drippers × 2 L/hour × 2 hours from 05:00. The tank holds 200 L.',
              '25 نقّاطة × لترين في الساعة × ساعتين من 05:00. سعة الخزان 200 لتر.',
            )}
          </p>
        </div>
        <div>
          <strong>{tr('One outdoor-air AC system', 'نظام تكييف يسحب هواءً خارجياً')}</strong>
          <p>
            {tr(
              '1,000 m³/hour of fresh air, running 24 hours. The system collects 80% of the water that condenses.',
              'يسحب 1,000 م³ من الهواء النقي في الساعة ويعمل طوال اليوم. يجمع 80٪ من المياه المتكثفة. مثال التشغيل النهاري من 8 صباحاً إلى 6 مساءً.',
            )}
          </p>
        </div>
      </div>
      <p className="hint">
        {tr(
          'Average litres per day · Examples only. Actual farms vary.',
          'متوسطات يومية باللتر · أمثلة توضيحية وليست معايير زراعية',
        )}
      </p>
      <div
        className="example-grid"
        role="table"
        aria-label={tr('Average litres per day', 'متوسط اللترات يومياً')}
      >
        <div role="row" className="example-row example-heading">
          <span role="columnheader">{tr('Case', 'الحالة')}</span>
          <span role="columnheader">{tr('Need', 'الطلب')}</span>
          <span role="columnheader">{tr('Collected', 'المجمّع')}</span>
          <span role="columnheader">{tr('Reused', 'المستخدم')}</span>
          <span role="columnheader">{tr('Well', 'البئر')}</span>
        </div>
        {rows.map(({ name, demand, result, direct }, i) => {
          const reused = result ? (direct ? result.tanks[0].used : result.used) / 365 : 0
          const unknown = result === null ? '—' : '…'
          return (
            <div key={i} data-testid={'example-' + i} role="row" className="example-row">
              <strong role="rowheader">{name}</strong>
              <bdi role="cell">{n(demand, Number.isInteger(demand) ? 0 : 2)}</bdi>
              <bdi role="cell">{result ? lit(result.total.captured / result.total.days) : unknown}</bdi>
              <bdi role="cell">{result ? lit(reused) : unknown}</bdi>
              <bdi role="cell">{result ? lit(Math.max(0, demand - reused)) : unknown}</bdi>
            </div>
          )
        })}
      </div>
      <p className="example-takeaway">
        {standard && (
          <>
            {tr(
              'With the same AC, the reference tank lets this line use',
              'مع المكيّف نفسه، يتيح الخزان في المثال الأساسي استخدام',
            )}{' '}
            <strong>
              {lit((standard.used - standard.tanks[0].used) / 365)}{' '}
              {tr('more litres per day', 'لتراً إضافياً في اليوم')}
            </strong>{' '}
            {tr(
              'than direct reuse at 05:00. Storage shifts water to the hours when plants need it.',
              'مقارنة بالريّ المباشر عند 05:00. يتيح التخزين استخدام المياه وقت الريّ.',
            )}
          </>
        )}
      </p>
      {plan.measured && (
        <p className="hint">
          {tr(
            'Your row uses the daily drain volume you entered. The other rows use weather.',
            'يستخدم صفّك كمية التصريف اليومية المدخلة، وتعتمد بقية الصفوف على الطقس.',
          )}
        </p>
      )}
      <div className="row">
        <button className="minor" onClick={() => focusPlan('setup')}>
          <ArrowUp size={15} />
          {tr('Edit my line', 'عدّل خط الريّ')}
        </button>
        <button className="action" onClick={onCost} data-testid="compare-cost">
          {tr('Check my payback', 'احسب فترة الاسترداد')}
          <ChevronRight size={15} />
        </button>
      </div>
    </div>
  )
}
