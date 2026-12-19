import { useState } from 'react'
import { ArrowDown, ArrowRight, MapPin } from 'lucide-react'
import { usePlan } from '@/lib/planner'
import { baseline, type Analysis, type Plan } from '@/model/hourly'
import { focusPlan } from './focusPlan'
import PlanGuide from './PlanGuide'
import './start-plan.css'

function exampleInputs(p: Plan) {
  return (
    !p.measured &&
    (['demand', 'start', 'duration', 'tank', 'flow', 'recovery', 'acHours', 'acStart'] as const).every(
      (key) => p[key] === baseline[key],
    )
  )
}

// The two pipes carry only water delivered to the line. A stopped source has no moving dashes.
function Garden({ ac, well }: { ac: boolean; well: boolean }) {
  return (
    <svg
      className="garden"
      aria-hidden="true"
      viewBox="0 0 360 93"
      fill="none"
      strokeWidth="1.8"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <g opacity=".4">
        <path d="M4 71q40-10 80 0t82 0m26 0q41-8 82 0t82 0M13 80h42m246 0h43M119 87h122" />
        <path d="M68 62q35-22 70-9m81-5q25-7 65 14" opacity=".45" />
      </g>
      <g stroke="var(--reuse)">
        <rect x="7" y="13" width="67" height="31" rx="6" fill="var(--ink)" />
        <path d="M13 35h55m-52 5h49m-4-20h5M18 51q-5 4 0 9m8-9q-5 4 0 9m8-9q-5 4 0 9" />
        <path d="M58 44v8a8 8 0 0 0 8 8h57c16 0 15 19 29 19h21" opacity=".32" strokeWidth="4" />
        {ac && <path className="to-tree" d="M58 44v8a8 8 0 0 0 8 8h57c16 0 15 19 29 19h21" />}
      </g>
      <g stroke="var(--well)">
        <path d="M290 46h56v21h-56z" fill="var(--ink)" />
        <path d="M294 46V23l24-13 24 13v23M288 26l30-17 30 17M298 28h40m-20 0v12m-4-3h8l-1 6h-6zM290 56h56m-40-10v10m24-10v10m-12 0v11" />
        <path d="M290 60h-53c-16 0-15 19-29 19h-21" opacity=".32" strokeWidth="4" />
        {well && <path className="to-tree" d="M290 60h-53c-16 0-15 19-29 19h-21" />}
      </g>
      <g stroke="var(--paper)">
        <path d="M167 81q13-7 26 0M178 77q7-21 0-44M184 77q4-24-6-44" />
        <path
          d="M178 34q-23-17-42 6 20-9 42-6-23-2-29 21 15-17 29-21-13 10-9 25 4-16 9-25 12 7 22 23 0-16-22-23 28-5 43 6-16-21-43-6 7-18 31-18-21-7-31 18 0-17-15-27 10 15 15 27-16-23-36-15 21 1 36 15Z"
          strokeWidth="1.2"
          fill="var(--paper)"
        />
        <path d="M150 79l-6-9m6 9 3-13m53 13 5-8m-5 8-3-10" />
      </g>
    </svg>
  )
}

export default function StartPlan({
  result,
  compare,
}: {
  result: Analysis | null | undefined
  compare: () => void
}) {
  const { p, tr, n, L, site, lang, record } = usePlan()
  const [selection, set] = useState(-1)
  const month = p.measured ? -1 : selection
  const data = month < 0 ? result?.total : result?.months[month]
  const part = data ? data.used / data.days / p.demand : 0
  const full = exampleInputs(p)
  const daily = (v: number) => n(v, v > 0 && v < 0.05 ? 2 : v >= 1000 ? 0 : 1)
  const amount = (v: number) => n(v, Number.isInteger(v) ? 0 : 2)
  const blocked = record.km > 50 && !p.measured
  return (
    <header className="welcome">
      <div className="intro">
        <div className="eyebrow">
          {tr('Al Dhafra · Groundwater protection', 'الظفرة · حماية المياه الجوفية')}
        </div>
        <h1>{tr('How much well water could your AC replace?', 'كم من مياه البئر يمكن أن يوفّر مكيّفك؟')}</h1>
        <p className="lede">
          {tr(
            'Thamad estimates how much AC drain water you can use for landscape irrigation and whether a tank could pay for itself.',
            'يقدّر ثمد كمية مياه المكيّف التي يمكن استخدامها لريّ خط واحد من المسطحات الخضراء، وهل يمكنك استرداد تكلفة الخزان.',
          )}
        </p>
        <p className="prepare">
          {tr(
            'Start with one irrigation line. Enter its daily use, watering times and tank size. Local weather helps us estimate AC water.',
            'ابدأ بخط ريّ واحد. أدخل استهلاكه اليومي وموعد الريّ ومدّته وسعة الخزان. نقدّر مياه المكيّف من الطقس المحلي.',
          )}
        </p>
        <div className="start-actions">
          <button className="action" data-testid="start-plan" onClick={() => focusPlan('setup')}>
            {full ? tr('Plan my irrigation', 'ابدأ خطتي') : tr('Edit my plan', 'عدّل خطتي')}{' '}
            <ArrowDown size={16} />
          </button>
          <PlanGuide result={result} />
        </div>
      </div>
      <div className="surface preview">
        <div className="row">
          <h2>
            <MapPin size={17} />
            {site.name[lang]}
          </h2>
          <span className="badge">{full ? tr('Worked example', 'مثال توضيحي') : tr('Your plan', 'خطتك')}</span>
        </div>
        {blocked ? (
          <p>
            {tr(
              'Choose a listed site for a local weather estimate.',
              'اختر موقعاً من القائمة لتقدير يعتمد على الطقس المحلي.',
            )}
          </p>
        ) : (
          <>
            <p className="hint">
              <bdi>
                {amount(p.demand)} {tr('L/day', 'لتر/يوم')}
              </bdi>{' '}
              ·{' '}
              {p.tank ? (
                <>
                  <bdi>
                    {amount(p.tank)} {L}
                  </bdi>{' '}
                  {tr('tank', 'للخزان')}
                </>
              ) : (
                tr('No tank', 'بدون خزان')
              )}{' '}
              · {tr('Daily average', 'المتوسط اليومي')}
            </p>
            {!p.measured && (
              <div className="switcher" role="group" aria-label={tr('Compare seasons', 'قارن المواسم')}>
                {[
                  [-1, tr('Full year', 'السنة')],
                  [6, tr('July', 'يوليو')],
                  [0, tr('January', 'يناير')],
                ].map(([v, label]) => (
                  <button
                    key={v}
                    aria-pressed={month === v}
                    data-testid={'period-' + v}
                    onClick={() => set(Number(v))}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
            <div
              className="water-split"
              data-wide={p.demand >= 10000}
              aria-live="polite"
              aria-busy={result === undefined}
            >
              <Garden ac={part > 1e-8} well={part < 0.99999999 && !!data} />
              <div className="row">
                <div>
                  <span className="label">{tr('From the AC', 'من المكيّف')}</span>
                  <strong data-testid="daily-reuse">
                    {data ? daily(data.used / data.days) : '…'} <small>{L}</small>
                  </strong>
                </div>
                <div>
                  <span className="label well">{tr('From the well', 'من البئر')}</span>
                  <strong data-testid="daily-well">
                    {data ? daily(data.well / data.days) : '…'} <small>{L}</small>
                  </strong>
                </div>
              </div>
              <div className="mix" aria-hidden>
                <i style={{ width: 100 * part + '%' }} />
              </div>
              <p>
                {result === null ? (
                  tr(
                    'Weather unavailable. Retry in the estimate below.',
                    'بيانات الطقس غير متوفرة. أعد المحاولة في قسم التقدير.',
                  )
                ) : !data ? (
                  tr('Checking the hourly water supply…', 'جارٍ حساب الإمداد بالساعة…')
                ) : p.measured ? (
                  tr(
                    'Repeats the same AC volume each day. Seasonal changes are excluded.',
                    'يفترض كمية ثابتة من المكيّف يومياً دون تغيّر موسمي.',
                  )
                ) : month === 0 && data.well > data.used ? (
                  tr(
                    'In January the AC supplies less than half the water needed. Keep the well available.',
                    'في يناير يوفّر المكيّف أقل من نصف الاحتياج. أبقِ البئر جاهزة.',
                  )
                ) : month === 6 ? (
                  tr(
                    'Try January to see how the same setup performs in winter.',
                    'اختر يناير لترى أداء النظام نفسه في الشتاء.',
                  )
                ) : (
                  <>
                    {tr(
                      'Without reuse, the well would supply all',
                      'من دون إعادة الاستخدام توفّر البئر كامل الكمية، وهي',
                    )}{' '}
                    <bdi>
                      {amount(p.demand)} {L}
                    </bdi>{' '}
                    {tr('each day.', 'يومياً.')}
                  </>
                )}
              </p>
            </div>
          </>
        )}
        <div className="preview-links">
          <button className="minor" disabled={!result || blocked} onClick={compare} data-testid="see-examples">
            {tr('Compare examples', 'قارن الأمثلة')}
          </button>
          <button
            className="minor"
            disabled={blocked}
            data-testid="see-result"
            onClick={() => focusPlan('balance')}
          >
            {tr('Annual estimate', 'التقدير السنوي')} <ArrowRight size={15} />
          </button>
        </div>
      </div>
    </header>
  )
}
