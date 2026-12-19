import { MotionConfig } from 'framer-motion';
import { Suspense, useEffect, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Link, Route, Switch, useLocation, Router as WouterRouter } from 'wouter';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { I18nProvider, useI18n } from '@/i18n/I18n';
import { SiteProvider } from '@/lib/SiteContext';
import { SkyProvider } from '@/components/sky/Sky';
import { Shell } from '@/components/thamad/Shell';
import Reuse from '@/pages/Reuse';
import { lazyPage, preloadPages } from '@/lib/lazyPage';

// Reuse is the landing page and ships with the app; the rest load in their own chunks
// and are fetched in the background right after the first paint.
const SiteCheck = lazyPage(() => import('@/pages/SiteCheck'));
const Field = lazyPage(() => import('@/pages/Field'));
const Tonight = lazyPage(() => import('@/pages/Tonight'));
const Coach = lazyPage(() => import('@/pages/Coach'));
const Plan = lazyPage(() => import('@/pages/Plan'));
const Certificate = lazyPage(() => import('@/pages/Certificate'));
const Proof = lazyPage(() => import('@/pages/Proof'));
const TrayPage = lazyPage(() => import('@/pages/Tray'));
const Network = lazyPage(() => import('@/pages/Network'), false);
const Kit = lazyPage(() => import('@/pages/Kit'));
const Method = lazyPage(() => import('@/pages/Method'));
const HiddenWater = lazyPage(() => import('@/pages/HiddenWater'));

const queryClient = new QueryClient();

function Lost() {
  const { t } = useI18n();
  return (
    <div className="flex min-h-[60vh] flex-col justify-end">
      <div className="eyebrow mb-3">404</div>
      <h1 className="font-display text-6xl">{t('notfound.title')}</h1>
      <Link href="/" className="mt-6 w-fit rounded-full bg-[hsl(28_88%_66%)] px-5 py-2.5 text-sm font-semibold text-[hsl(232_45%_10%)]" data-testid="link-back-home">{t('notfound.back')}</Link>
    </div>
  );
}

function Router() {
  useEffect(() => { preloadPages(); }, []);
  return (
    <RoutedErrorBoundary>
      <Suspense fallback={<div className="veil h-48 animate-pulse rounded-2xl" role="status" aria-busy="true" />}>
      <Switch>
        <Route path="/" component={Reuse} />
        <Route path="/field" component={Field} />
        <Route path="/yield" component={SiteCheck} />
        <Route path="/plan" component={Plan} />
        <Route path="/hidden-water" component={HiddenWater} />
        <Route path="/certificate" component={Certificate} />
        <Route path="/proof" component={Proof} />
        <Route path="/tonight" component={Tonight} />
        <Route path="/coach" component={Coach} />
        <Route path="/measure" component={TrayPage} />
        <Route path="/tray" component={TrayPage} />
        <Route path="/observatory" component={Network} />
        <Route path="/network" component={Network} />
        <Route path="/kit" component={Kit} />
        <Route path="/method" component={Method} />
        <Route component={Lost} />
      </Switch>
      </Suspense>
    </RoutedErrorBoundary>
  );
}

function RoutedErrorBoundary({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}>{children}</ErrorBoundary>;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <I18nProvider>
        <SiteProvider>
          <SkyProvider>
            <TooltipProvider delayDuration={200}>
              <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
                <MotionConfig reducedMotion="user"><Shell>
                  <Router />
                </Shell></MotionConfig>
              </WouterRouter>
              <Toaster />
            </TooltipProvider>
          </SkyProvider>
        </SiteProvider>
      </I18nProvider>
    </QueryClientProvider>
  );
}

export default App;
