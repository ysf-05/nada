import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { I18nProvider } from './i18n/I18n'
import { SiteProvider } from './lib/SiteContext'
import { Shell } from './app/Shell'
import Tonight from './screens/Tonight'
import Coach from './screens/Coach'
import Tray from './screens/Tray'
import Network from './screens/Network'
import Kit from './screens/Kit'
import Method from './screens/Method'

export default function App() {
  return (
    <I18nProvider>
      <SiteProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<Shell />}>
              <Route index element={<Tonight />} />
              <Route path="coach" element={<Coach />} />
              <Route path="tray" element={<Tray />} />
              <Route path="network" element={<Network />} />
              <Route path="kit" element={<Kit />} />
              <Route path="method" element={<Method />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </SiteProvider>
    </I18nProvider>
  )
}
