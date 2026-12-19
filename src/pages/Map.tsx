import { useState } from 'react'
import { Link } from 'wouter'
import { ArrowRight, Minus, Plus, MapPin } from 'lucide-react'
import { coast } from '@/lib/coast'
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
  const { p, record, setSiteId, n, lang, tr } = usePlan()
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
      <b>{value == null ? '—' : n((100 * value) / (365 * p.demand), 1) + '%'}</b>
    </button>
  )
}

export default function MapPage() {
  const { p, lang, tr, record, climate, change, setSiteId, n, L } = usePlan()
  const selected = useModel(climate.id, { ...p, measured: false }, true)
  const [zoom, setZoom] = useState(1)
  const [cx, cy] = point(climate)
  const width = 870 / zoom,
    height = 738 / zoom
  const left = Math.max(0, Math.min(870 - width, cx - width / 2)),
    top = Math.max(0, Math.min(738 - height, cy - height / 2))
  return (
    <>
      <header className="intro">
        <div className="eyebrow">{tr('Al Dhafra · 9 weather records', 'الظفرة · 9 سجلات طقس')}</div>
        <h1>{tr('Compare farm locations', 'قارن مواقع المزارع')}</h1>
        <p>
          {tr(
            'Pick a marker or a row. Each location uses the same irrigation schedule and AC settings.',
            'اختر علامة أو صفاً. تستخدم جميع المواقع جدول الري وإعدادات التكييف نفسها.',
          )}
        </p>
      </header>
      {p.measured && (
        <p className="surface mb-4">
          {tr(
            'Your fixed litres would be identical everywhere. The map compares weather estimates. Opening a plan here switches to weather mode.',
            'الكميات الثابتة متماثلة في كل مكان. تعرض الخريطة تقديرات الطقس وتُفعّلها عند فتح الخطة.',
          )}
        </p>
      )}
      <div className="map-layout">
        <section className="surface atlas">
          <div className="geo" dir="ltr">
            <svg viewBox={[left, top, width, height].join(' ')} aria-hidden="true">
              <defs>
                <pattern id="grid" width="75" height="82" patternUnits="userSpaceOnUse">
                  <path d="M0 82V0H75" fill="none" stroke="#fff" opacity=".14" />
                </pattern>
                <linearGradient id="land" x1="0" y1="0" x2=".5" y2="1">
                  <stop stopColor="#d7ad77" />
                  <stop offset="1" stopColor="#9e5d42" />
                </linearGradient>
              </defs>
              <path d={coast} fill="url(#land)" stroke="#ffddb2" strokeWidth="2" />
              <rect width="870" height="738" fill="url(#grid)" />
              <text x="650" y="86" textAnchor="middle" fontSize="23" fill="#bce4e6">
                {tr('Arabian Gulf', 'الخليج العربي')}
              </text>
              <text
                x="316"
                y="536"
                textAnchor="middle"
                fill="#543427"
                fontSize="37"
                fontWeight="600"
                fontFamily="var(--app-font-serif)"
              >
                {tr('Al Dhafra', 'الظفرة')}
              </text>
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
            <a
              className="credit"
              href="https://www.naturalearthdata.com/downloads/10m-physical-vectors/10m-land/"
            >
              Natural Earth
            </a>
          </div>
          <div className="row">
            <div>
              <h3>
                <MapPin size={18} />
                {climate.name[lang]}
              </h3>
              <p className="hint">{selected == null ? '…' : n(selected) + ' ' + tr('L/year', 'لتر/سنة')}</p>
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
        </section>
        <section className="surface places">
          <h2>{tr('Potential well water replaced', 'مياه البئر الممكن توفيرها')}</h2>
          <p className="hint">
            <bdi>
              {n(p.demand)} {L}/{tr('day', 'يوم')} · {n(p.tank)} {L} · {n(p.flow)} m³/h
            </bdi>
          </p>
          <div className="location">
            <span>#</span>
            <b>{tr('Area', 'الموقع')}</b>
            <b>{tr('L/year', 'لتر/سنة')}</b>
            <b>{tr('Share', 'النسبة')}</b>
          </div>
          {sites.map((site, i) => (
            <Area key={site.id} site={site} index={i} />
          ))}
          <p className="hint">
            {tr(
              'Approximate town centres. Mezaira’a shares Liwa’s record. Liwa and Tal Moreeb share a grid cell with different elevation adjustments.',
              'مراكز تقريبية. تستخدم مزيرعة سجل ليوا. تقع ليوا وتل مرعب في خلية واحدة مع تعديل الارتفاع.',
            )}
          </p>
        </section>
      </div>
    </>
  )
}
