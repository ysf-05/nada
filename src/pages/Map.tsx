import { useState } from 'react'
import { Link } from 'wouter'
import { ArrowRight, Minus, Plus, MapPin, ChevronDown } from 'lucide-react'
import terrain from '@/lib/dhafra.webp'
import { SITES, type Site } from '@/lib/sites'
import { useModel, usePlan } from '@/lib/planner'

const sites = SITES.filter((s) => s.id === s.climateId)
function point(site: Site) {
  return [(site.lon - 51.35) * 300, (24.9 - site.lat) * 328]
}
// Short leader lines separate closely spaced site markers on small screens.
function label(s: Site, z: number) {
  const [x, y] = point(s)
  const dy =
    ({ 'liwa-village': -28, 'tal-moreeb': 25, marawah: -32, ruwais: 11 } as Record<string, number>)[s.id] ?? 0
  return [x, y + (z === 1 ? dy : 0)]
}
function Area({ site, index }: { site: Site; index: number }) {
  const { p, record, setSiteId, n, lang, tr, percent } = usePlan()
  const value = useModel(site.id, { ...p, measured: false }, true)
  return (
    <button
      className="location"
      data-testid={'area-' + site.id}
      aria-pressed={record.id === site.id}
      onClick={() => setSiteId(site.id)}
    >
      <span>{index + 1}</span>
      <b>{site.name[lang]}</b>
      <b>{value == null ? (value === null ? tr('Unavailable', 'غير متاح') : '…') : n(value)}</b>
      <b dir="ltr">{value == null ? '—' : percent((100 * value) / (365 * p.demand))}</b>
    </button>
  )
}

export default function MapPage() {
  const { p, lang, tr, record, climate, change, setSiteId, n, L } = usePlan()
  const selected = useModel(climate.id, { ...p, measured: false }, true)
  const [credits, showCredits] = useState(false)
  const [zoom, setZoom] = useState(1)
  const [cx, cy] = point(climate)
  const width = 870 / zoom,
    height = 738 / zoom
  const left = Math.max(0, Math.min(870 - width, cx - width / 2)),
    top = Math.max(0, Math.min(738 - height, cy - height / 2))
  return (
    <>
      <header className="intro">
        <div className="eyebrow">{tr('Al Dhafra · Local climate', 'الظفرة · المناخ المحلي')}</div>
        <h1>
          {tr('How does location affect water reuse?', 'كيف يؤثّر الموقع في كمية المياه المعاد استخدامها؟')}
        </h1>
        <p>
          {tr(
            'Select a pin or a row to compare well water savings with the same AC, tank and watering schedule.',
            'اختر موقعاً على الخريطة أو من القائمة لمقارنة الوفر في مياه البئر مع تثبيت إعدادات المكيّف وسعة الخزان وجدول الري.',
          )}
        </p>
      </header>
      {p.measured && (
        <p className="surface mb-4">
          {tr(
            'Your daily reading stays the same everywhere. This map uses local weather instead. Opening a plan here switches it to weather estimates.',
            'قراءتك اليومية ثابتة في كل المواقع. تعتمد الخريطة على الطقس المحلي، وعند فتح الخطة من هنا ستُستخدم تقديرات الطقس.',
          )}
        </p>
      )}
      <div className="map-layout">
        <section className="surface atlas">
          <div className="geo" dir="ltr" data-area={climate.id}>
            <svg viewBox={[left, top, width, height].join(' ')} aria-hidden="true">
              <image href={terrain} width={870} height={738} preserveAspectRatio="none" />
              <defs>
                <pattern id="grid" width="150" height="164" patternUnits="userSpaceOnUse">
                  <path d="M0 164V0H150" fill="none" stroke="white" opacity=".22" />
                </pattern>
              </defs>
              <rect width="870" height="738" fill="url(#grid)" />
              {zoom === 1 && (
                <>
                  <text x="521" y="71" textAnchor="middle" fontSize="25" fill="#c0e6e6" fontWeight={500}>
                    {tr('Arabian Gulf', 'الخليج العربي')}
                  </text>
                  <text
                    x="305"
                    y="517"
                    textAnchor="middle"
                    fill="#613620"
                    fontSize="44"
                    fontWeight="650"
                    fontFamily="var(--app-font-serif)"
                  >
                    {tr('Al Dhafra', 'الظفرة')}
                  </text>
                </>
              )}
              {sites.map((s) => {
                const [x, y] = point(s)
                return (
                  <path
                    key={s.id}
                    d={'M' + x + ',' + y + 'V' + label(s, zoom)[1]}
                    stroke="#131e2d"
                    strokeWidth={3}
                  />
                )
              })}
            </svg>
            {sites.map((s, i) => {
              const [x, y] = label(s, zoom)
              if (x < left + 20 || x > left + width - 20 || y < top + 20 || y > top + height - 20) return null
              const active = record.id === s.id
              return (
                <button
                  key={s.id}
                  data-testid={'pin-' + s.id}
                  aria-label={s.name[lang]}
                  aria-pressed={active}
                  className="pin"
                  style={{ left: (100 * (x - left)) / width + '%', top: (100 * (y - top)) / height + '%' }}
                  onClick={() => setSiteId(s.id)}
                >
                  {i + 1}
                  {active && (
                    <span
                      className={x - left > width * 0.53 ? 'pin-name west' : 'pin-name'}
                      dir={lang === 'ar' ? 'rtl' : 'ltr'}
                    >
                      {s.name[lang]}
                    </span>
                  )}
                </button>
              )
            })}
            <div className="zoom">
              <button disabled={zoom !== 1} aria-label={tr('Zoom in', 'تكبير')} onClick={() => setZoom(2)}>
                <Plus size={16} />
              </button>
              <button disabled={zoom !== 2} aria-label={tr('Zoom out', 'تصغير')} onClick={() => setZoom(1)}>
                <Minus size={16} />
              </button>
            </div>
            <div className="map-scale" aria-hidden="true">
              <span />
              {zoom === 1 ? 50 : 25} {tr('km', 'كم')}
            </div>
            <div className="compass" aria-hidden="true">
              <span />N
            </div>
          </div>
          <div className="row">
            <div>
              <h2 className="selected-place">
                <MapPin size={18} />
                {climate.name[lang]}
              </h2>
              <p className="hint">
                {selected === null
                  ? tr('Unavailable', 'غير متاح')
                  : selected === undefined
                    ? '…'
                    : n(selected) + ' ' + tr('L/year', 'لتر/سنة')}
              </p>
            </div>
            <Link
              className="action"
              href="/"
              onClick={() => {
                setSiteId(climate.id)
                change({ measured: false })
              }}
            >
              {tr('Open plan', 'افتح الخطة')}
              <ArrowRight size={16} />
            </Link>
          </div>
          <footer className="map-credits">
            <div className="credit-links" dir="ltr">
              <a href="https://esa-worldcover.org/en/data-access" target="_blank" rel="noreferrer">
                ESA WorldCover ↗
              </a>
              <a
                href="https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM"
                target="_blank"
                rel="noreferrer"
              >
                Copernicus DEM ↗
              </a>
              <button
                type="button"
                aria-expanded={credits}
                aria-controls="map-attribution"
                onClick={() => showCredits(!credits)}
              >
                {tr('Credits', 'الحقوق')} <ChevronDown size={12} />
              </button>
            </div>
            <div id="map-attribution" hidden={!credits}>
              <small dir="ltr">
                © ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by
                ESA WorldCover consortium ·{' '}
                <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">
                  CC BY 4.0 ↗
                </a>
              </small>
              <small dir="ltr">
                Produced using Copernicus WorldDEM-90 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH
                2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.
              </small>
            </div>
          </footer>
        </section>
        <section className="surface places">
          <h2>{tr('Estimated well water savings', 'الوفر المقدّر في مياه البئر')}</h2>
          <p className="hint">
            <bdi>
              {n(p.demand)} {L}/{tr('day', 'يوم')} · {tr('Tank', 'الخزان')} {n(p.tank)} {L} ·{' '}
              {tr('Airflow', 'تدفّق الهواء')} <bdi dir="ltr">{n(p.flow)} m³/h</bdi>
            </bdi>
          </p>
          <div className="location">
            <span>#</span>
            <b>{tr('Area', 'الموقع')}</b>
            <b>{tr('L/year', 'لتر/سنة')}</b>
            <b>{tr('Of demand', 'من الطلب')}</b>
          </div>
          {sites.map((site, i) => (
            <Area key={site.id} site={site} index={i} />
          ))}
          <p className="hint">
            {tr(
              'Pins are approximate. Mezaira’a uses Liwa’s weather. Liwa and Tal Moreeb share a weather grid cell, adjusted for elevation.',
              'تشير العلامات إلى مواقع تقريبية. تستخدم مزيرعة سجل ليوا. تقع ليوا وتل مرعب في خلية طقس واحدة مع تصحيح الارتفاع لكل موقع.',
            )}
          </p>
        </section>
      </div>
    </>
  )
}
