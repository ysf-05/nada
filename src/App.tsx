import { MotionConfig } from 'framer-motion'
import { Suspense, useEffect } from 'react'
import { Route, Switch, Redirect, Router as WouterRouter } from 'wouter'
import { I18nProvider } from '@/i18n/I18n'
import { SiteProvider } from '@/lib/SiteContext'
import { SkyProvider } from '@/components/sky/Sky'
import { Shell } from '@/components/thamad/Shell'
import { PlanProvider } from '@/lib/planner'
import Reuse from '@/pages/Reuse'
import { lazyPage, preloadPages } from '@/lib/lazyPage'

const Field = lazyPage(() => import('@/pages/Field'))
const MapPage = lazyPage(() => import('@/pages/Map'))
const Proof = lazyPage(() => import('@/pages/Proof'))
export default function App() {
  useEffect(() => {
    preloadPages()
  }, [])
  return (
    <I18nProvider>
      <SiteProvider>
        <PlanProvider>
          <SkyProvider>
            <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
              <MotionConfig reducedMotion="user">
                <Shell>
                  <Suspense fallback={<div className="veil h-48 rounded-2xl" role="status" aria-busy="true" />}>
                    <Switch>
                      <Route path="/" component={Reuse} />
                      <Route path="/map" component={MapPage} />
                      <Route path="/field" component={Field} />
                      <Route path="/proof" component={Proof} />
                      {['network', 'observatory', 'hidden-water'].map((old) => (
                        <Route key={old} path={'/' + old}>
                          <Redirect to="/map" replace />
                        </Route>
                      ))}
                      <Route>
                        <Redirect to="/" replace />
                      </Route>
                    </Switch>
                  </Suspense>
                </Shell>
              </MotionConfig>
            </WouterRouter>
          </SkyProvider>
        </PlanProvider>
      </SiteProvider>
    </I18nProvider>
  )
}
