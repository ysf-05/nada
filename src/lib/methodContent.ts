// Method page copy. Factual only: equations, parameters, limitations, hardware.
export const METHOD = {
  en: {
    yieldTitle: 'Long-term yield',
    yieldItems: [
      { title: 'Well water displaced', text: 'Start empty. For each day, add recoverable AC water to storage, meet the fixed irrigation demand, cap the remaining stock at tank capacity and discard overflow. The well covers the deficit. Scale daily means to 365 days. This assumes all demand would otherwise come from a well. The 25% reduction is an optional sensitivity test.' },
      { title: 'Weather record', text: 'Hourly ERA5 reanalysis (Copernicus C3S) from 1 January 2010, via the Open-Meteo archive, for each site’s ~30 km grid cell.' },
      { title: 'Passive tray', text: 'Every night in the record runs through the tray model below: uncover at sunset, close at the peak. Liquid per tray = captured × r × c.' },
      { title: 'Machine energy', text: 'While a machine runs and condenses water it is assumed to draw its rated-point power, 350 Wh per litre × 220 L a day ÷ 24 h ≈ 3.2 kW (ASSUMPTION). kWh per litre at a site = kWh used ÷ litres made over the whole record. Plans assume machines stop when the tank is full.' },
      { title: 'AC condensate', text: 'Litres per hour = 1.2 kg/m³ × fresh-air flow × (w_outdoor − w_coil), counted when the outdoor air is 22 °C or warmer (ASSUMPTION) and holds more water than saturated air leaving the coil at 11 °C (the KAUST study’s design point; 13 and 9 °C are the low and high cases, ASSUMPTION). Stored per 1,000 m³/h and scaled to the flow you enter. Water from people and cooking indoors is left out.' },
      { title: 'Water-from-air machine', text: 'Output per hour = rated output ÷ 24 × (w − w_coil) ÷ (w_rated − w_coil), where w is the water the air holds per kg of dry air and w_coil that of saturated air at the cold coil. It is anchored to the maker’s rated point, capped at the maker’s stated maximum of 220 L a day, is zero outside the maker’s operating range and assumes constant airflow, so it is likely optimistic in hot, dry air.' },
      { title: 'P50 and P90', text: 'For each calendar month, P50 is the median day and P90 is the output reached or exceeded on 9 days in 10 (the 10th percentile), across every year of the record.' },
      { title: 'Field log', text: 'Compare well use on matched days. Each pair contributes the smaller of baseline minus trial well use and metered AC delivered. Increases reduce the total. Manual entries stay in this browser and do not change climate estimates.' },
      { title: 'Output bands', text: 'Average output as a share of the rating is grouped using {works}% and {part}%. These thresholds describe yield. They do not establish financial viability.' },
    ],
    model: 'Model',
    isoTitle: 'Equilibrium uptake',
    isoText: 'Grams of water per gram of dry gel at relative humidity RH (a fraction from 0 to 1). Fitted through two measured points; outside 30–70% RH it is an extrapolation and is marked unvalidated.',
    kinTitle: 'Uptake over the night',
    kinText: 'First-order approach to equilibrium, solved exactly for each hour with that hour’s forecast RH. When RH falls, u falls too (desorption). k scales the isotherm and is 1 until a tray is calibrated.',
    trayTitle: 'From gel to water',
    trayText: 'Captured water is what the load cell measures. Liquid collected is modelled until the cup is weighed.',
    timesTitle: 'Times and verdict',
    timesText: 'Uncover when the sun sets. Close at the modelled peak, and no later than when the sun clears 5°. Collect after {h} hours of sun (elevation above 15°, cloud below 70%). The verdict compares mid-case uptake with {good} g/g (good) and {fair} g/g (fair).',
    capTitle: 'Plausibility flag',
    capText: 'Forecasts above {cap} kg of water per m² per night are flagged, not clipped.',
    calTitle: 'Calibration',
    calText: 'For each τ on a log grid from 0.25 to 12 h, k has a closed-form least-squares value because the model is linear in k when uptake starts at zero. The τ with the smallest squared error is kept.',
    params: 'Parameters',
    col: { name: 'Parameter', low: 'Low', mid: 'Mid', high: 'High', basis: 'Basis' },
    assumption: 'Assumption',
    config: 'Setting',
    crossCheck: 'Cross-check: {label} reach {u0}–{u1} g/g at {rh0}–{rh1}% RH.',
    limits: 'Limitations',
    limitList: [
      'The isotherm comes from two laboratory points on one family of gels. Home-made gels will differ; the low and high cases cover 0.7× to 1.2×.',
      'τ, the release fraction and the collection efficiency are assumptions until tray data calibrates them.',
      'Uptake depends only on RH in this model. Gel temperature, solar heating, wind and dust are not modelled.',
      'Forecasts are for a grid cell at 2 m height. The air just above a tray on the sand can be more or less humid.',
      'Load cells drift with temperature. Thamad flags readings that fall below the evening baseline.',
      'Water from salt-loaded gels has not been tested for drinking quality here. Test it before anyone drinks it.',
      'Verdict thresholds are app choices, not physical constants.',
    ],
    hardware: 'Hardware',
    hwText: 'The tray needs no electricity. This sensing kit only measures it. Parts: ESP32 development board, HX711 amplifier, 5 kg bar load cell, SHT31 humidity and temperature sensor, USB power bank.',
    wiring: 'Wiring',
    firmware: 'Firmware posts {device_id, ts, grams, rh, temp_c} every 5 minutes. Sketch: hardware/thamad_tray in the repository.',
    sources: 'Sources',
  },
  ar: {
    yieldTitle: 'الإنتاج على المدى الطويل',
    yieldItems: [
      { title: 'مياه البئر المستبدلة', text: 'نبدأ بخزّان فارغ ونضيف يوميًا مياه التكثيف القابلة للاسترداد ونلبّي طلب الري الثابت. نخزّن الباقي حتى سعة الخزان ونهمل الفائض. يغطّي البئر العجز. نضرب المتوسط في 365 يومًا ونفترض أن البئر يغطي كامل الطلب قبل التجربة. خفض الإنتاج 25% اختبار حساسية اختياري.' },
      { title: 'سجل الطقس', text: 'بيانات ERA5 لإعادة التحليل بالساعة (كوبرنيكوس C3S) منذ 1 يناير 2010، عبر أرشيف Open-Meteo، لخلية شبكة كل موقع (نحو 30 كم).' },
      { title: 'الصينية السلبية', text: 'كل ليلة في السجل تمر عبر نموذج الصينية أدناه: كشف عند الغروب وإغلاق عند الذروة. السائل لكل صينية = الملتقط × r × c.' },
      { title: 'طاقة الجهاز', text: 'يُفترض أن يسحب الجهاز أثناء عمله وتكثيفه للماء قدرة نقطة التشغيل المقنّنة: 350 واط ساعة لكل لتر × 220 لترًا في اليوم ÷ 24 ساعة ≈ 3.2 كيلوواط (افتراض). كيلوواط ساعة لكل لتر في موقع = الطاقة المستهلكة ÷ اللترات المنتجة على كامل السجل. تفترض الخطط توقف الأجهزة حين يمتلئ الخزان.' },
      { title: 'ماء تكثيف المكيّف', text: 'اللترات في الساعة = 1.2 كغ/م³ × تدفق الهواء الخارجي × (w_الخارج − w_الملف)، وتُحسب حين تكون حرارة الهواء الخارجي 22 °م أو أكثر (افتراض) ويحمل ماءً أكثر من الهواء المشبع الخارج من الملف عند 11 °م (نقطة تصميم دراسة كاوست؛ و13 و9 °م هما الحالتان الدنيا والعليا، افتراض). تُخزَّن النتائج لكل 1000 م³/س وتُضرب في التدفق الذي تدخله. لا يُحسب ماء الأشخاص والطبخ في الداخل.' },
      { title: 'جهاز استخلاص الماء من الهواء', text: 'الإنتاج في الساعة = الإنتاج المقنّن ÷ 24 × (w − w_coil) ÷ (w_rated − w_coil)، حيث w كمية الماء في كل كغ من الهواء الجاف و w_coil للهواء المشبع عند الملف البارد. مثبّت على نقطة الإنتاج المقنّنة من المصنّع، ويساوي صفرًا خارج نطاق التشغيل، ومحدود بالحد الأقصى الذي يذكره المصنّع وهو 220 لترًا في اليوم، ويفترض تدفق هواء ثابتًا، لذا قد يكون متفائلًا في الهواء الحار الجاف.' },
      { title: 'P50 و P90', text: 'لكل شهر، P50 هو اليوم الوسيط و P90 هو الإنتاج الذي يتحقق أو يُتجاوز في 9 أيام من 10 (المئين العاشر)، عبر كل سنوات السجل.' },
      { title: 'السجل الميداني', text: 'نقارن الضخ في يومين متماثلين. نأخذ القيمة الأصغر بين انخفاض الضخ وحجم مياه المكيّف المستخدمة. تخصم الزيادات من المجموع. تُحفظ القراءات في هذا المتصفح فقط ولا تغيّر تقديرات المناخ.' },
      { title: 'نطاقات الإنتاج', text: 'نصنّف متوسط الإنتاج مقارنة بالمقنّن بحدّين {works}% و{part}%. تصف الحدود الإنتاج ولا تثبت الجدوى المالية.' },
    ],
    model: 'النموذج',
    isoTitle: 'الامتصاص عند التوازن',
    isoText: 'غرامات الماء لكل غرام من الجل الجاف عند رطوبة نسبية RH (كسر من 0 إلى 1). المنحنى مُطابق على نقطتين مقيستين؛ خارج نطاق 30–70٪ هو استقراء ويُعلَّم بأنه غير موثّق.',
    kinTitle: 'الامتصاص خلال الليل',
    kinText: 'اقتراب من التوازن من الرتبة الأولى، يُحل بدقة لكل ساعة برطوبة تلك الساعة المتوقعة. عندما تنخفض الرطوبة تنخفض u أيضًا. المعامل k يضاعف المنحنى ويساوي 1 حتى تُعايَر الصينية.',
    trayTitle: 'من الجل إلى الماء',
    trayText: 'الماء الملتقط هو ما يقيسه حسّاس الوزن. الماء المجموع قيمة نموذجية حتى يوزن الكوب.',
    timesTitle: 'الأوقات والتقييم',
    timesText: 'اكشف الصينية عند الغروب. أغلقها عند ذروة النموذج، وقبل أن ترتفع الشمس 5°. اجمع الماء بعد {h} ساعات من الشمس (ارتفاع فوق 15° وغيوم أقل من 70٪). التقييم يقارن الامتصاص الأوسط بـ{good} غ/غ (جيدة) و{fair} غ/غ (متوسطة).',
    capTitle: 'علامة المعقولية',
    capText: 'التوقعات التي تتجاوز {cap} كغ ماء لكل م² في الليلة تُعلَّم ولا تُقص.',
    calTitle: 'المعايرة',
    calText: 'لكل قيمة τ على شبكة لوغاريتمية من 0.25 إلى 12 ساعة، لـk قيمة مغلقة بطريقة المربعات الصغرى لأن النموذج خطي في k عندما يبدأ الامتصاص من الصفر. نحتفظ بـτ ذات الخطأ الأصغر.',
    params: 'المعاملات',
    col: { name: 'المعامل', low: 'أدنى', mid: 'أوسط', high: 'أعلى', basis: 'الأساس' },
    assumption: 'افتراض',
    config: 'إعداد',
    crossCheck: 'للمقارنة: {label} تبلغ {u0}–{u1} غ/غ عند رطوبة {rh0}–{rh1}٪.',
    limits: 'القيود',
    limitList: [
      'منحنى الامتصاص مأخوذ من نقطتين مخبريتين لعائلة واحدة من الجل. الجل المصنوع منزليًا يختلف؛ الحالتان الدنيا والعليا تغطيان 0.7× إلى 1.2×.',
      'τ ونسبة الإطلاق وكفاءة التجميع افتراضات حتى تعايرها بيانات الصينية.',
      'الامتصاص في هذا النموذج يعتمد على الرطوبة فقط. حرارة الجل والتسخين الشمسي والرياح والغبار غير ممثّلة.',
      'التوقعات لخلية شبكية على ارتفاع 2 م. الهواء فوق الصينية على الرمل قد يكون أرطب أو أجف.',
      'حسّاسات الوزن تنحرف مع الحرارة. يعلّم ثمد القراءات التي تنخفض عن وزن المساء.',
      'لم تُختبر هنا صلاحية ماء الجل المحمّل بالملح للشرب. اختبره قبل أن يشربه أحد.',
      'حدود التقييم اختيارات في التطبيق وليست ثوابت فيزيائية.',
    ],
    hardware: 'العتاد',
    hwText: 'الصينية لا تحتاج إلى كهرباء. هذه العدّة للقياس فقط. القطع: لوحة ESP32، مضخّم HX711، حسّاس وزن 5 كغ، حسّاس رطوبة وحرارة SHT31، بطارية USB.',
    wiring: 'التوصيل',
    firmware: 'البرنامج يرسل {device_id, ts, grams, rh, temp_c} كل 5 دقائق. الملف: hardware/thamad_tray في المستودع.',
    sources: 'المصادر',
  },
}

export const WIRING = `Load cell        HX711
  red    ─────── E+
  black  ─────── E−
  white  ─────── A−
  green  ─────── A+

HX711            ESP32
  VCC    ─────── 3V3
  GND    ─────── GND
  DT     ─────── GPIO 16
  SCK    ─────── GPIO 4

SHT31            ESP32
  VIN    ─────── 3V3
  GND    ─────── GND
  SDA    ─────── GPIO 21
  SCL    ─────── GPIO 22`
