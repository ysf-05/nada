import { Link } from 'wouter'
import { ArrowRight, BookOpen, CheckCircle2, FlaskConical } from 'lucide-react'
import { usePlan, useModel } from '@/lib/planner'
import station from '@/model/delma-check.json'
import { GROUNDWATER_SOURCE, CONDENSATE_SOURCE } from '@/model/condensate'
import { baseline } from '@/model/hourly'

export default function Proof() {
  const { p, tr, n, yr, climate, lang } = usePlan()
  const r = useModel(climate.id, p, false)
  return (
    <>
      <header className="intro">
        <div className="eyebrow">{tr('Evidence · Al Dhafra', 'الأدلة · الظفرة')}</div>
        <h1>{tr('What the numbers can tell us', 'ماذا تخبرنا الأرقام؟')}</h1>
        <p>
          {tr(
            'Abu Dhabi pumps groundwater faster than it recharges. Thamad tests how much of one well-fed line an existing AC drain could cover.',
            'تُسحب المياه الجوفية في أبوظبي أسرع من تجددها. نقدر ما يمكن لمياه التكييف تغطيته من خط ري واحد.',
          )}
        </p>
      </header>
      <div className="proof-grid">
        <section className="surface">
          <h2>
            <FlaskConical size={20} />
            {tr('Your estimate', 'تقديرك')} · {climate.name[lang]}
          </h2>
          {p.measured ? (
            <p>
              {tr(
                'Fixed mode repeats your collected litres evenly over each day’s AC hours. It cannot predict seasonal variation. Try a second plan with a dry-season reading.',
                'يوزّع الوضع الثابت الكمية بالتساوي خلال ساعات التشغيل يومياً ولا يتنبأ بالتغير الموسمي. جرّب قراءة لموسم جاف.',
              )}
            </p>
          ) : (
            <>
              <p>
                {tr(
                  'The air temperature leaving the cooling coil changes how much water condenses. Here is the effect on your plan.',
                  'تؤثر حرارة الهواء الخارج من ملف التبريد في كمية المياه. هذا أثرها على خطتك.',
                )}
              </p>
              {r?.range ? (
                <table>
                  <thead>
                    <tr>
                      <th>{tr('Warmer', 'أدفأ')} · 13°C</th>
                      <th>{tr('Plan', 'الخطة')} · 11°C</th>
                      <th>{tr('Cooler', 'أبرد')} · 9°C</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      {[r.range[0], r.used, r.range[1]].map((v, i) => (
                        <td key={i}>{n(v)}</td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              ) : r === null ? (
                tr('Weather unavailable', 'الطقس غير متاح')
              ) : (
                '…'
              )}
              <p className="hint">
                {yr} · {tr('Three assumptions, no probability assigned.', 'ثلاث فرضيات بلا احتمالات محددة.')}
              </p>
            </>
          )}
          <details>
            <summary>{tr('How each hour works', 'كيف نحسب كل ساعة')}</summary>
            <ul>
              {[
                tr(
                  'Weather mode uses 140,256 local hours from 2010–2025. Cooling starts at 22°C outdoors within AC hours.',
                  'يستخدم وضع الطقس 140,256 ساعة محلية بين 2010 و2025. يبدأ التبريد عند 22 درجة خارجاً خلال التشغيل.',
                ),
                tr(
                  'Outdoor dry-air mass × moisture removed × collection rate. Actual airflow, elevation-adjusted pressure and saturated leaving air. Indoor moisture and cycling are omitted.',
                  'كتلة الهواء الخارجي الجاف × فرق الرطوبة × كفاءة الجمع. نعدّل الضغط للارتفاع ونفترض تشبع الهواء الخارج ونهمل الرطوبة الداخلية ودورات التشغيل.',
                ),
                tr(
                  'Start empty. Use available water during irrigation, store surplus up to capacity and discard overflow. The well covers any gap.',
                  'نبدأ بخزان فارغ. نستخدم المتاح أثناء الري ونخزن الفائض حتى السعة ونتخلص من الباقي ونسحب العجز من البئر.',
                ),
                tr(
                  'A daily average × 365 gives an annual equivalent. Demand stays constant. No evaporation, pipe losses after collection or tank ageing.',
                  'المتوسط اليومي × 365 يعطي التقدير السنوي. الطلب ثابت ونهمل التبخر وفواقد النقل بعد الجمع وتقادم المياه.',
                ),
              ].map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </details>
        </section>
        <section className="surface">
          <h2>
            <CheckCircle2 size={20} />
            {tr('Tank sizing check', 'اختبار سعة الخزان')}
          </h2>
          <p>
            {tr(
              'For the original Liwa example, 2010–2021 weather selected a 200 L tank. We then tested it on 2022–2025 weather with an empty tank.',
              'اختير خزان 200 لتر لمثال ليوا حسب طقس 2010–2021 ثم اختُبر فارغاً باستخدام طقس 2022–2025.',
            )}
          </p>
          <strong className="big">95.3%</strong>
          <p>
            {tr(
              'of the water a 500 L tank could replace in those four years. All nine records reached 95% or more with their selected sizes.',
              'من الكمية التي يوفرها خزان 500 لتر خلال السنوات الأربع. بلغت كل السجلات التسعة 95٪ أو أكثر بالسعة المختارة لكل منها.',
            )}
          </p>
          <p className="hint">
            {tr('Fixed example', 'مثال ثابت')} · {baseline.demand} {tr('L/day', 'لتر/يوم')} · 05:00–07:00 ·
            1,000 m³/h · 24h · 80%
          </p>
          <a className="source" href={import.meta.env.BASE_URL + 'tank-check.csv'} download>
            {tr('Download all nine checks', 'تحميل الاختبارات التسعة')} ↓
          </a>
        </section>
        <section className="surface">
          <h2>{tr('Delma airport weather check', 'مقارنة الطقس بمطار دلما')}</h2>
          <p>
            {tr(
              'We ran the same AC model on 3,808 matching hours of station and grid weather from January to July 2019.',
              'شغلنا النموذج نفسه على 3,808 ساعات متطابقة بين المحطة والشبكة من يناير إلى يوليو 2019.',
            )}
          </p>
          <table>
            <thead>
              <tr>
                <th>{tr('Station', 'المحطة')}</th>
                <th>{tr('Grid', 'الشبكة')}</th>
                <th>{tr('Mean absolute gap', 'متوسط الفرق المطلق')}</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                {[station.stationLPH, station.gridLPH, station.outputMAE].map((x) => (
                  <td key={x}>{n(x, 2)}</td>
                ))}
              </tr>
            </tbody>
          </table>
          <p className="hint">
            {tr(
              'L/hour at 1,000 m³/h. The grid gives a higher average here. Neither series measures actual condensate.',
              'لتر/ساعة عند 1,000 م³/ساعة. تعطي الشبكة متوسطاً أعلى هنا. لا تقيس السلسلتان مياه التكثيف الفعلية.',
            )}
          </p>
          <Link href="/field" className="source">
            {tr('Check with real meter readings', 'تحقق بقراءات العداد')} <ArrowRight size={15} />
          </Link>
        </section>
        <section className="surface">
          <h2>
            <BookOpen size={19} />
            {tr('Sources & methods', 'المصادر والمنهجية')}
          </h2>
          {[
            [
              GROUNDWATER_SOURCE.url,
              tr('Environment Agency – Abu Dhabi · groundwater', 'هيئة البيئة – أبوظبي · المياه الجوفية'),
            ],
            [
              'https://open-meteo.com/en/docs/historical-weather-api',
              'ERA5 · Copernicus C3S / Open-Meteo · CC BY 4.0',
            ],
            [CONDENSATE_SOURCE.url, tr('KAUST · condensate study', 'كاوست · دراسة مياه التكثيف')],
            [
              'https://handbook.ashrae.org/Handbooks/F25/SI/F25_Ch01/F25_Ch01_si.aspx',
              tr('ASHRAE · moist air equations', 'ASHRAE · معادلات الهواء الرطب'),
            ],
            [station.source, tr('NOAA · Delma observations (CSV)', 'NOAA · بيانات دلما (CSV)')],
          ].map(([url, label]) => (
            <a className="source" key={url} href={url} target="_blank" rel="noreferrer">
              {label} ↗
            </a>
          ))}
        </section>
      </div>
    </>
  )
}
