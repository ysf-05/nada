import { lazy, Suspense } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { I18nProvider } from './i18n/I18n'
import { SiteProvider } from './lib/SiteContext'
import { Shell } from './app/Shell'
import Tonight from './screens/Tonight'

// Split by screen so the first visit only downloads Tonight; the map library loads only on Network
const Coach = lazy(() => import('./screens/Coach'))
const Tray = lazy(() => import('./screens/Tray'))
const Network = lazy(() => import('./screens/Network'))
const Kit = lazy(() => import('./screens/Kit'))
const Method = lazy(() => import('./screens/Method'))

export default function App() {
  return (
    <I18nProvider>
      <SiteProvider>
        <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Routes>
            <Route element={<Shell />}>
              <Route index element={<Tonight />} />
              <Route path="coach" element={<Suspense fallback={null}><Coach /></Suspense>} />
              <Route path="tray" element={<Suspense fallback={null}><Tray /></Suspense>} />
              <Route path="network" element={<Suspense fallback={null}><Network /></Suspense>} />
              <Route path="kit" element={<Suspense fallback={null}><Kit /></Suspense>} />
              <Route path="method" element={<Suspense fallback={null}><Method /></Suspense>} />
            </Route>
          </Routes>
        </BrowserRouter>
      </SiteProvider>
    </I18nProvider>
  )
}
