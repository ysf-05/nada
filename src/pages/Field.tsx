import { useState } from 'react'
import { Download, Plus, Trash2 } from 'lucide-react'
import { useI18n } from '@/i18n/I18n'
import { useSite } from '@/lib/SiteContext'
import { observed, type Reading } from '@/model/reuse'
import { download } from '@/lib/scenario'
import { SitePicker } from '@/components/thamad/Shell'
import { Panel, btn, useFmt } from '@/components/thamad/bits'

export default function Field() {
  const { site } = useSite()
  const key = site.id === 'device' ? [site.id, site.lat, site.lon].join('-') : site.id
  return <Log key={key} storageKey={'thamad.field.' + key} />
}

function Log({ storageKey }: { storageKey: string }) {
  const { lang, t } = useI18n()
  const tr = (en: string, ar: string) => (lang === 'ar' ? ar : en)
  const { n } = useFmt()
  const { site } = useSite()
  const [today] = useState(() =>
    new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Dubai' }).format(new Date()),
  )
  const [rows, setRows] = useState<Reading[]>(() => {
    try {
      const data = JSON.parse(localStorage.getItem(storageKey) || '[]')
      if (
        Array.isArray(data) &&
        data.every(
          (x) => /^\d{4}-\d\d-\d\d$/.test(x.date) && [x.before, x.after, x.reused].every(Number.isFinite),
        )
      )
        return data
    } catch {
      /* Empty log */
    }
    return []
  })
  const [persistent, setPersistent] = useState(true)
  const [date, setDate] = useState(today)
  const [remove, setRemove] = useState('')
  const taken = rows.some((x) => x.date === date)
  function save(data: Reading[]) {
    setRows(data)
    try {
      localStorage.setItem(storageKey, JSON.stringify(data))
      setPersistent(true)
    } catch {
      setPersistent(false)
    }
  }
  const result = observed(rows)
  const fields = [
    ['before', tr('Baseline well (L)', 'سحب البئر قبل التجربة (لتر)')],
    ['after', tr('Trial well (L)', 'سحب البئر أثناء التجربة (لتر)')],
    ['reused', tr('AC delivered (L)', 'مياه التكييف الواصلة للري (لتر)')],
  ]
  function csv() {
    download(site.id + '-field', [
      [
        'source',
        'site',
        'trial_date',
        'baseline_well_L',
        'trial_well_L',
        'ac_delivered_L',
        'bounded_difference_L',
      ],
      ...rows.map((r) => [
        'manual_unverified',
        site.id,
        r.date,
        r.before,
        r.after,
        r.reused,
        observed([r]).bounded,
      ]),
    ])
  }
  return (
    <div>
      <header className="intro">
        <div className="eyebrow">{tr('Al Dhafra · Well meter', 'الظفرة · عدّاد البئر')}</div>
        <div className="row">
          <h1>{tr('Did you pump less well water?', 'هل انخفض ضخّ مياه البئر؟')}</h1>
          <SitePicker />
        </div>
        <p>
          {tr(
            'Compare two similar days on one irrigation line, with and without AC water.',
            'قارن بين يومين متشابهين على خط ري واحد، أحدهما بمياه المكيّف والآخر من دونها.',
          )}
        </p>
      </header>
      <div className="grid gap-5 lg:grid-cols-[1fr_1.25fr]">
        <Panel>
          <h2 className="log-heading">{tr('How to compare two days', 'كيف تقارن بين يومين؟')}</h2>
          <ol className="instructions mt-4 space-y-3 text-sm">
            <li>
              {tr(
                'Baseline day · Subtract the starting well reading from the ending reading. Use no AC water.',
                'احسب مسحوبات البئر خلال يوم عادي دون مياه المكيّف من فرق قراءتي العدّاد.',
              )}
            </li>
            <li>
              {tr(
                'Before reuse · Have a qualified operator check water quality, separation and local rules.',
                'اطلب من مختص التحقق من جودة المياه لغير الشرب وفصل الشبكات والمتطلبات المحلية قبل إعادة الاستخدام.',
              )}
            </li>
            <li>
              {tr(
                'Trial day · Match weather, irrigation and tank levels. Meter well and AC water separately.',
                'اختر يوماً مماثلاً في الطقس واحتياجات الري ومستوى الخزان. قِس كمية مياه البئر ومياه المكيّف الواصلة إلى الخط كلّاً على حدة.',
              )}
            </li>
          </ol>
          <p className="mt-5 text-sm text-[color:var(--reuse)]">
            {tr(
              'Repeat on comparable days. Other factors can also reduce pumping.',
              'كرّر القياس وتجاهل الأيام غير المتكافئة. انخفاض الضخ وحده لا يثبت السبب.',
            )}
          </p>
        </Panel>
        <Panel>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (taken) return
              const form = e.currentTarget
              const d = new FormData(form)
              save(
                [
                  {
                    date,
                    before: Number(d.get('before')),
                    after: Number(d.get('after')),
                    reused: Number(d.get('reused')),
                  },
                  ...rows,
                ].sort((a, b) => b.date.localeCompare(a.date)),
              )
              form.reset()
              setDate('')
            }}
          >
            <h2 className="log-heading mb-4">{tr('Enter meter readings', 'أدخل قراءات العدّاد')}</h2>
            <div className="grid gap-4 sm:grid-cols-2 text-sm">
              <label>
                {tr('Trial date', 'تاريخ التجربة')}
                <input
                  required
                  type="date"
                  max={today}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className={btn.input + ' mt-2 min-w-0'}
                  data-testid="field-date"
                />
              </label>
              {fields.map(([key, label]) => (
                <label key={key}>
                  {label}
                  <input
                    type="number"
                    required
                    name={key}
                    data-testid={'field-' + key}
                    min={0}
                    max={1000000}
                    step="0.01"
                    inputMode="decimal"
                    className={btn.input + ' mt-2'}
                  />
                </label>
              ))}
            </div>
            <label className="flex items-start gap-3 text-sm my-4">
              <input className="mt-1" type="checkbox" required data-testid="field-confirm" />
              {tr('These are real readings for comparable days.', 'هذه قراءات حقيقية لأيام متكافئة.')}
            </label>
            {taken && (
              <p role="alert" className="text-sm mb-3">
                {tr(
                  'A reading exists for this date. Choose another date.',
                  'هناك قراءة لهذا التاريخ. اختر تاريخًا آخر.',
                )}
              </p>
            )}
            <button disabled={taken} className={btn.primary} data-testid="field-save">
              <Plus size={16} />
              {tr('Save comparison', 'حفظ المقارنة')}
            </button>
          </form>
          <p role="status" className="mt-4 text-xs">
            {persistent
              ? tr(
                  'Private to this browser and site. Export before clearing data.',
                  'تُحفظ في هذا المتصفح لهذا الموقع فقط. صدّرها قبل مسح البيانات. لا تتغير النماذج بإدخالاتك.',
                )
              : tr('Storage unavailable. Export before leaving.', 'التخزين غير متاح. صدّر قبل المغادرة.')}
          </p>
        </Panel>
      </div>
      <Panel className="mt-5" data-testid="field-results">
        {rows.length === 0 ? (
          <p>
            {tr(
              'No meter readings yet. Save a comparison to see the difference.',
              'لا توجد قراءات للعدّاد بعد. احفظ مقارنة لعرض الفرق.',
            )}
          </p>
        ) : (
          <>
            <div className="flex flex-wrap gap-5 justify-between items-center">
              <h2 className="log-heading">
                {tr('Estimated net well water saved', 'صافي الوفر المقدّر في مياه البئر')} ·{' '}
                {n(result.bounded, 2)} {t('unit.L')}
              </h2>
              <button className={btn.ghost} onClick={csv} data-testid="field-export">
                <Download size={16} /> CSV
              </button>
            </div>
            <p className="my-4 text-sm">
              {tr('Raw reduction', 'الانخفاض قبل التعديل')} · {n(result.net, 2)} {t('unit.L')} ·{' '}
              {tr(
                'Each reduction is capped at AC water delivered. Increases count against the total. Manual entries are unverified.',
                'لا يتجاوز الوفر كمية مياه المكيّف المستخدمة، وتُخصم الزيادات. القراءات اليدوية غير متحقّق منها.',
              )}
            </p>
            <div className="overflow-x-auto">
              <table className="num w-full min-w-[600px] text-sm text-start">
                <thead>
                  <tr>
                    {[
                      tr('Date', 'التاريخ'),
                      ...fields.map((x) => x[1]),
                      tr('Change (L)', 'الفرق (لتر)'),
                      tr('Remove', 'حذف'),
                    ].map((x) => (
                      <th key={x} className="text-start">
                        {x}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.date}>
                      <td>
                        <bdi dir="ltr">{r.date}</bdi>
                      </td>
                      <td>{n(r.before, 2)}</td>
                      <td>{n(r.after, 2)}</td>
                      <td>{n(r.reused, 2)}</td>
                      <td>{n(observed([r]).bounded, 2)}</td>
                      <td>
                        {remove === r.date ? (
                          <div className="flex gap-3">
                            <button
                              onClick={() => {
                                save(rows.filter((x) => x.date !== r.date))
                                setRemove('')
                              }}
                            >
                              {tr('Delete', 'احذف')}
                            </button>
                            <button onClick={() => setRemove('')}>{tr('Cancel', 'تراجع')}</button>
                          </div>
                        ) : (
                          <button
                            className="p-2"
                            aria-label={tr('Remove ', 'احذف ') + r.date}
                            onClick={() => setRemove(r.date)}
                          >
                            <Trash2 size={16} />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </Panel>
    </div>
  )
}
