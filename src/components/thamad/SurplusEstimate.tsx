import { usePlan } from '@/lib/planner'
import { buyers, surplus, type Buyer } from '@/model/surplus'
import { tariffLink } from '@/model/tariffs'
import NumberField from './NumberField'

export default function SurplusEstimate({ overflow }: { overflow: number }) {
  const { p, change, tr, lang, n, yr } = usePlan()
  const { sold, reference, price, gross, net, breakEven } = surplus(overflow, p)
  const labels = {
    commercial: tr('Commercial landscaping', 'ريّ المساحات الخضراء التجارية'),
    villa: tr('Villa garden · expat red band', 'حديقة فيلا · الشريحة الحمراء للوافدين'),
    farm: tr('Private non-commercial farm', 'مزرعة خاصة غير تجارية'),
    recycled: tr('Recycled water customer', 'مستهلك مياه معاد تدويرها'),
    offer: tr('Enter a buyer’s offer', 'أدخل عرض المشتري'),
  }
  const currency = tr('AED', 'درهم')
  const unit = tr('AED/m³', 'درهم/م³')
  const money = (v: number) => (
    <bdi>
      {v !== 0 && Math.abs(v) < 0.01 ? n(v, 4) : n(v, 2)} {currency}
    </bdi>
  )
  const rate = (v: number) => (
    <bdi>
      {n(v, Number.isInteger(v * 100) ? 2 : 3)} {unit}
    </bdi>
  )
  if (overflow <= 0)
    return (
      <p className="hint">
        {tr('No overflow remains after irrigation and storage.', 'لا يتبقى فائض بعد الري والتخزين.')}
      </p>
    )
  return (
    <div className="sale-tool">
      <p className="hint">
        {tr(
          'What if a buyer could use the overflow for irrigation? These examples assume no confirmed sale. Payback above excludes resale.',
          'ماذا لو أمكن لمشترٍ استخدام الفائض للري؟ هذه أمثلة افتراضية. لا يدخل إيراد البيع في حساب فترة الاسترداد أعلاه.',
        )}
      </p>
      <div className="fields">
        <label>
          {tr('Buyer scenario', 'سيناريو المشتري')}
          <select
            data-testid="buyer"
            value={p.buyer}
            onChange={(e) => change({ buyer: e.target.value as Buyer })}
          >
            {buyers.map((b) => (
              <option key={b} value={b}>
                {labels[b]}
              </option>
            ))}
          </select>
        </label>
        {reference === null ? (
          <NumberField
            id="saleOffer"
            label={tr('Offer (AED/m³)', 'سعر العرض (درهم/م³)')}
            value={p.saleOffer}
            onChange={(saleOffer) => change({ saleOffer })}
          />
        ) : (
          <div className="unit-price">
            {tr('Example price · half the tariff', 'سعر افتراضي · نصف التعرفة')}
            {rate(price)}
          </div>
        )}
      </div>
      {reference !== null && (
        <p className="hint">
          {tr('Buyer pays', 'يدفع المشتري حالياً')} {rate(reference)}{' '}
          {tr(
            'for utility water. We split that avoided cost equally as an example. No buyer or bid is verified.',
            'لمياه الشبكة في هذا المثال. نفترض تقاسم التكلفة المتجنبة بالتساوي. لم نتأكد من وجود مشترٍ أو عرض.',
          )}{' '}
          <a
            target="_blank"
            rel="noopener noreferrer"
            href={
              p.buyer === 'villa' ? tariffLink(lang).replace('/business/', '/residential/') : tariffLink(lang)
            }
          >
            {' '}
            {tr('TAQA 2025', 'طاقة 2025')} ↗
          </a>
        </p>
      )}
      <div className="fields">
        <NumberField
          id="saleShare"
          label={tr('Overflow captured and sold (%)', 'نسبة الفائض المجمّع والمباع (%)')}
          value={p.saleShare}
          max={100}
          onChange={(saleShare) => change({ saleShare })}
        />
        <NumberField
          id="saleCosts"
          label={tr('Sale costs (AED/year)', 'تكاليف البيع (درهم/سنة)')}
          value={p.saleCosts}
          max={100000000}
          onChange={(saleCosts) => change({ saleCosts })}
        />
      </div>
      <p className="hint">
        {tr(
          'Allow for collection losses and buyer demand. Include testing, treatment, permits, storage and delivery in costs.',
          'راعِ فاقد الجمع وطلب المشتري. أدرج تكاليف الفحص والمعالجة والتراخيص والتخزين والتوصيل.',
        )}
      </p>
      <div className="quote-output" aria-live="polite">
        <div className="cost-pair">
          <div data-testid="sale-gross">
            {tr('Gross / year', 'الإيراد السنوي')}
            {money(gross)}
          </div>
          <div data-testid="sale-net" className={net < 0 ? 'sale-loss' : ''}>
            {tr('After costs / year', 'بعد التكاليف سنوياً')}
            {money(net)}
          </div>
        </div>
        <div className="quote-stats">
          <span>
            {tr('Sold', 'الكمية المباعة')}{' '}
            <bdi data-testid="sale-volume">
              {n(sold, sold > 0 && sold < 10 ? 2 : 0)} {yr}
            </bdi>
          </span>
          {breakEven !== null && p.saleCosts > 0 && (
            <span>
              {tr('Break-even price', 'سعر التعادل')}
              {rate(Math.ceil(breakEven * 100) / 100)}
            </span>
          )}
        </div>
      </div>
    </div>
  )
}
