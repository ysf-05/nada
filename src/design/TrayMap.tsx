import { useEffect, useRef } from 'react'
import * as maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
// Bundling moves MapLibre away from its worker file, so point it at the worker explicitly
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'

maplibregl.setWorkerUrl(new URL(workerUrl, location.href).href)

export interface MapTray { id: string; name: string; lat: number; lon: number; simulated: boolean; label: string }

const AL_DHAFRA: [[number, number], [number, number]] = [[51.4, 22.7], [54.7, 24.5]]
let rtlRequested = false

export function TrayMap({ trays, ariaLabel }: { trays: MapTray[]; ariaLabel: string }) {
  const el = useRef<HTMLDivElement>(null)
  const map = useRef<maplibregl.Map | null>(null)
  const markers = useRef<maplibregl.Marker[]>([])

  useEffect(() => {
    if (!el.current) return
    if (!rtlRequested) {
      rtlRequested = true
      // Shapes Arabic place names correctly; loaded only when Arabic labels appear
      maplibregl.setRTLTextPlugin('https://unpkg.com/@mapbox/mapbox-gl-rtl-text@0.3.0/dist/mapbox-gl-rtl-text.js', true).catch(() => {})
    }
    map.current = new maplibregl.Map({
      container: el.current,
      style: 'https://tiles.openfreemap.org/styles/dark',
      bounds: AL_DHAFRA,
      fitBoundsOptions: { padding: 24 },
      attributionControl: { compact: true },
      cooperativeGestures: true,
    })
    map.current.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right')
    return () => { map.current?.remove(); map.current = null }
  }, [])

  useEffect(() => {
    const m = map.current
    if (!m) return
    markers.current.forEach((mk) => mk.remove())
    markers.current = trays.map((t) => {
      const dot = document.createElement('button')
      dot.type = 'button'
      dot.setAttribute('aria-label', `${t.name}: ${t.label}`)
      dot.className = t.simulated
        ? 'h-4 w-4 rounded-full border-2 border-dashed border-[#e3a857] bg-[#e3a857]/30'
        : 'h-4 w-4 rounded-full border-2 border-[#f2ebdd] bg-[#8ed8d0]'
      const popup = new maplibregl.Popup({ offset: 12, closeButton: false, className: 'nada-popup' }).setText(`${t.name}\n${t.label}`)
      return new maplibregl.Marker({ element: dot }).setLngLat([t.lon, t.lat]).setPopup(popup).addTo(m)
    })
  }, [trays])

  return <div ref={el} role="region" aria-label={ariaLabel} className="h-[22rem] w-full overflow-hidden rounded-sm border border-ivory/15 md:h-[30rem]" />
}
