import { lazy, Suspense } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { I18nProvider } from './i18n/I18n'
import { SiteProvider } from './lib/SiteContext'
import { Shell } from './app/Shell'
import Tonight from './screens/Tonight'
import Coach from './screens/Coach'
import Tray from './screens/Tray'
import Kit from './screens/Kit'
import Method from './screens/Method'

// The map library is large; load it only on the Network screen
const Network = lazy(() => import('./screens/Network'))

export default function App() {
  return (
    <I18nProvider>
      <SiteProvider>
        <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Routes>
            <Route element={<Shell />}>
              <Route index element={<Tonight />} />
              <Route path="coach" element={<Coach />} />
              <Route path="tray" element={<Tray />} />
              <Route path="network" element={<Suspense fallback={null}><Network /></Suspense>} />
              <Route path="kit" element={<Kit />} />
              <Route path="method" element={<Method />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </SiteProvider>
    </I18nProvider>
  )
}
