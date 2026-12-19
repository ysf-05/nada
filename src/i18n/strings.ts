// UI strings. English is the default; Arabic is right-to-left.
// Arabic copy should be reviewed by a native speaker before the final demo.
export const en = {
  'nav.main': 'Main',
  'lang.switch': 'عربي',
  'lang.switchLabel': 'Switch to Arabic',
  'site.label': 'Site',
  'site.device': 'My location',
  'site.locating': 'Finding your location…',
  'site.locateFailed': 'Location unavailable. Pick a site instead.',
  'unit.L': 'L',
  'sky.label': 'Sky',
  'sky.sunset': 'Sunset',
  'sky.night': 'Night',
  'sky.sunrise': 'Sunrise',
  'sky.day': 'Day',
  'sky.auto': 'Live sky',
} as const
export type StringKey = keyof typeof en
export const ar: Record<StringKey, string> = {
  'nav.main': 'الرئيسية',
  'lang.switch': 'English',
  'lang.switchLabel': 'التبديل إلى الإنجليزية',
  'site.label': 'الموقع',
  'site.device': 'موقعي',
  'site.locating': 'جارٍ تحديد موقعك…',
  'site.locateFailed': 'تعذّر تحديد الموقع. اختر موقعًا من القائمة.',
  'unit.L': 'لتر',
  'sky.label': 'السماء',
  'sky.sunset': 'الغروب',
  'sky.night': 'الليل',
  'sky.sunrise': 'الشروق',
  'sky.day': 'النهار',
  'sky.auto': 'السماء الآن',
}
