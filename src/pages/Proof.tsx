import { Link } from 'wouter'
import { ArrowRight, Plus, Minus, BookOpen, CheckCircle2, FlaskConical } from 'lucide-react'
import { usePlan, useModel } from '@/lib/planner'
import station from '@/model/delma-check.json'
import { GROUNDWATER_SOURCE, CONDENSATE_SOURCE } from '@/model/condensate'

export default function Proof() {
  const { p, tr, n, yr, climate, lang, L, percent } = usePlan()
  const r = useModel(climate.id, p, false)
  const c = r?.check
  const tank = (v: number) => n(v, Number.isInteger(v) ? 0 : 2) + ' ' + L
  return (
    <>
      <header className="intro">
        <div className="eyebrow">{tr('Al Dhafra · Model checks', 'الظفرة · التحقّق من النموذج')}</div>
        <h1>{tr('What affects your estimate?', 'ما الذي يؤثّر في تقديرك؟')}</h1>
        <p>
          {tr(
            'Overpumping threatens Liwa’s fresh groundwater. Check how much well water your plan could replace while keeping irrigation constant.',
            'يهدّد الضخ المفرط المياه الجوفية العذبة في ليوا. تحقّق من مقدار ما قد توفّره خطتك من مياه البئر مع ثبات كمية الري.',
          )}
        </p>
      </header>
      <div className="proof-grid">
        <section className="surface">
          <h2>
            <FlaskConical size={20} />
            {p.measured ? (
              tr('Daily drain volume', 'كمية مياه المكيّف اليومية')
            ) : (
              <>
                {tr('AC water', 'مياه المكيّف')} · {climate.name[lang]}
              </>
            )}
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
                  'تتغيّر كمية المياه المتكثّفة بتغيّر درجة حرارة الهواء الخارج من ملف التبريد. إليك أثر ذلك على خطتك.',
                )}
              </p>
              {r?.range ? (
                <table>
                  <thead>
                    <tr>
                      <th>
                        {tr('Warmer', 'أدفأ')} <bdi dir="ltr">13 °C</bdi>
                      </th>
                      <th>
                        {tr('Plan', 'الخطة')} <bdi dir="ltr">11 °C</bdi>
                      </th>
                      <th>
                        {tr('Cooler', 'أبرد')} <bdi dir="ltr">9 °C</bdi>
                      </th>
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
                {yr} · {tr('Three assumptions, no probability assigned.', 'ثلاثة سيناريوهات دون ترجيح أحدها.')}
              </p>
            </>
          )}
          <details>
            <summary>
              {tr('How we calculate hourly reuse', 'كيف نحسب إعادة الاستخدام كل ساعة؟')}
              <span className="disclosure-symbol" aria-hidden>
                <Plus size={17} />
                <Minus size={17} />
              </span>
            </summary>
            <ul>
              {[
                tr(
                  'Weather mode uses 140,256 local hours from 2010–2025. Cooling starts at 22°C outdoors within AC hours.',
                  'يعتمد التقدير على 140,256 ساعة من بيانات الطقس من عام 2010 إلى عام 2025 بالتوقيت المحلي. نفترض بدء التبريد عند بلوغ الحرارة الخارجية 22 درجة مئوية خلال ساعات التشغيل.',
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
                  'المتوسط اليومي × 365 يعطي التقدير السنوي. نفترض ثبات الطلب ولا نحسب التبخر أو فواقد النقل بعد الجمع أو أثر مدة التخزين.',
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
            {tr('Tank performance over time', 'أداء الخزان عبر السنوات')}
          </h2>
          {p.measured ? (
            <p>
              {tr(
                'A repeated daily volume has no weather history to test. Log paired well readings to check actual substitution.',
                'لا توجد بيانات طقس لاختبار الكمية اليومية الثابتة. سجّل قراءات البئر المتقابلة للتحقق من الوفر الفعلي.',
              )}
            </p>
          ) : r === undefined ? (
            '…'
          ) : !c ? (
            <p>
              {tr(
                'No comparison available. Check weather, airflow and collection.',
                'لا تتوفر مقارنة. تحقّق من الطقس وتدفق الهواء ونسبة الجمع.',
              )}
            </p>
          ) : (
            <>
              <p>
                {c.tank === c.reference
                  ? tr(
                      'Only the largest tank met the 95% reuse target in 2010–2021. Here is how the next smaller size performed in 2022–2025.',
                      'حقق أكبر خزان وحده هدف 95٪ بين 2010 و2021. نقارن أداء السعة الأصغر التالية بين 2022 و2025.',
                    )
                  : tr(
                      'Using your schedule and 2010–2021 weather, the smallest tested size to deliver at least 95% of the largest tank’s reuse was ',
                      'وفقاً لجدولك وطقس الأعوام من 2010 إلى 2021، كانت أصغر سعة مختبرة تتيح إعادة استخدام 95٪ على الأقل مما يتيحه أكبر خزان هي ',
                    ) +
                    tank(c.tank) +
                    '.'}
              </p>
              <div className="check-score">
                <strong className="big" dir="ltr" data-testid="retained">
                  {percent(c.ratio * 100)}
                </strong>
                <span>
                  {tr(
                    'of the ' + tank(c.reference) + ' tank’s reuse in 2022–2025',
                    'من كمية المياه التي أتاح خزان بسعة ' +
                      tank(c.reference) +
                      ' إعادة استخدامها من 2022 إلى 2025',
                  )}
                </span>
              </div>
              <div className="check-bars">
                {[
                  [c.compared, c.used],
                  [c.reference, c.maxUsed],
                ].map(([size, used], i) => (
                  <div key={i}>
                    <bdi>{tank(size)}</bdi>
                    <span>
                      <i style={{ width: Math.min(100, (used / c.maxUsed) * 100) + '%' }} />
                    </span>
                    <bdi>
                      {n(used)} {yr}
                    </bdi>
                  </div>
                ))}
              </div>
              <p className="hint">
                {c.ratio < 0.95
                  ? tr(
                      'The smaller size fell below 95% on later weather. Check local drain volumes before choosing a tank.',
                      'لم تبلغ السعة الأصغر 95٪ في السنوات اللاحقة. تحقّق من كمية التصريف قبل اختيار خزان.',
                    )
                  : tr(
                      'Both tanks started empty in 2022. This tests sizing against later weather, without field measurements.',
                      'بدأ الخزانان فارغين عام 2022. يعتمد الاختبار على طقس السنوات اللاحقة دون قياسات ميدانية.',
                    )}
              </p>
            </>
          )}
          <a className="source" href={import.meta.env.BASE_URL + 'tank-check.csv'} download>
            {tr('Download the original nine-site example', 'تحميل المثال الأصلي للمواقع التسعة')} ↓
          </a>
        </section>
        <section className="surface">
          <h2>{tr('Weather check at Delma Airport', 'مقارنة ببيانات مطار دلما')}</h2>
          <p>
            {tr(
              'We ran the same AC model on 3,808 matching hours of station and grid weather from January to July 2019.',
              'طبّقنا النموذج نفسه على بيانات محطة المطار وشبكة الطقس خلال 3,808 ساعات مشتركة من يناير إلى يوليو 2019.',
            )}
          </p>
          <table>
            <thead>
              <tr>
                <th>{tr('Station', 'المحطة')}</th>
                <th>{tr('Grid', 'الشبكة')}</th>
                <th>{tr('Mean gap', 'متوسط الفارق')}</th>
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
              'L/hour at 1,000 m³/h. Mean gap is the average absolute hourly difference. Both estimates use weather, with no drain measurements.',
              'باللتر في الساعة عند تدفّق 1,000 م³/ساعة. نحسب متوسط القيمة المطلقة للفارق كل ساعة. يستند التقديران إلى الطقس دون قياسات فعلية لمياه التصريف.',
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
          <p>
            {tr(
              'Abu Dhabi’s groundwater metering initiative targets 22,000 well meters. Thamad uses manual readings to check one line.',
              'تستهدف مبادرة أبوظبي تركيب 22,000 عدّاد على آبار المياه الجوفية. يستخدم ثمد قراءات يدوية لفحص خط واحد.',
            )}
          </p>
          {[
            [
              'https://www.ead.gov.ae/-/media/Project/EAD/EAD/Biodiversity/ADSOE-2024.pdf#page=48',
              tr(
                'EAD · Liwa groundwater & salinity, pp. 94–95',
                'هيئة البيئة · المياه الجوفية وملوحتها في ليوا، ص 94 و95',
              ),
            ],
            [
              'https://www.ead.gov.ae/-/media/Project/EAD/EAD/English-EAD-Annual-Report-2025.pdf#page=50',
              tr(
                'EAD · 2025 metering target, pp. 98–99',
                'هيئة البيئة · خطة عدّادات الآبار لعام 2025، ص 98 و99',
              ),
            ],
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
