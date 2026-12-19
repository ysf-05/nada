// Reference schedule only. No retail water rate is applied to a private well.
export const utilityRates = {
  farm: 3.13,
  commercial: 7.84,
  recycled: 1.7,
} as const
export const farmFils = 4.5
export const costSources = ['well', 'pump', 'farm', 'commercial', 'recycled', 'bill'] as const
export type CostSource = (typeof costSources)[number]
export const tariffLink = (lang: 'en' | 'ar') =>
  'https://www.addc.ae/' + (lang === 'ar' ? 'ar-AE' : 'en-US') + '/business/Pages/RatesAndTariffs2025.aspx'
export const licensingLink = 'https://doe.gov.ae/en/faqs'
export function costLabel(source: CostSource, tr: (en: string, ar: string) => string) {
  switch (source) {
    case 'well':
      return tr('Well · my pumping cost', 'بئر · تكلفة الضخ')
    case 'pump':
      return tr('Well · pump electricity', 'بئر · كهرباء المضخة')
    case 'farm':
      return tr('Private farm water', 'مياه مزرعة خاصة')
    case 'commercial':
      return tr('Commercial farm water', 'مياه مزرعة تجارية')
    case 'recycled':
      return tr('Purchased recycled water', 'مياه معاد تدويرها مشتراة')
    case 'bill':
      return tr('Water · my bill rate', 'مياه · سعر فاتورتي')
  }
}
