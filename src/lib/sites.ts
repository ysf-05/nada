// Al Dhafra sites. Coordinates are approximate town or landmark centres;
// the forecast grid (Open-Meteo, ~1–11 km) is coarser than any error here.
export interface Site {
  id: string
  name: { en: string; ar: string }
  lat: number
  lon: number
}

export const TIMEZONE = 'Asia/Dubai'

export const SITES: Site[] = [
  { id: 'tal-moreeb', name: { en: 'Tal Moreeb', ar: 'تل مرعب' }, lat: 22.98, lon: 53.8 },
  { id: 'liwa-village', name: { en: 'Liwa Village', ar: 'قرية ليوا' }, lat: 23.12, lon: 53.77 },
  { id: 'mezairaa', name: { en: "Mezaira'a", ar: 'مزيرعة' }, lat: 23.1436, lon: 53.7881 },
  { id: 'madinat-zayed', name: { en: 'Madinat Zayed', ar: 'مدينة زايد' }, lat: 23.6571, lon: 53.7034 },
  { id: 'ruwais', name: { en: 'Ruwais', ar: 'الرويس' }, lat: 24.0858, lon: 52.7208 },
  { id: 'sila', name: { en: 'Sila', ar: 'السلع' }, lat: 24.05, lon: 51.76 },
  { id: 'marawah', name: { en: 'Marawah coast', ar: 'ساحل مروح' }, lat: 24.29, lon: 53.3 },
]

export const DEFAULT_SITE_ID = 'liwa-village'
