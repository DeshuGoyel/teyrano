// BrowseApp: the buyer surface's shell + tiny hash router. Routes follow
// docs/PAGES_BUYER.md: / (P01), /search (P02), /home/:id (P03), /costs (P04),
// /can-i-buy (P05), trust/static pages (P06), /dev/ui (component showcase),
// anything else -> the honest NotFound. No backend calls on any route.
import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { BuyerProvider, useHashRoute } from './store';
import { Header, Footer, MobileTabBar } from '../components/ui/chrome';
import { Compare } from '../components/ui/compare';
import { Toast } from '../components/ui/overlay';
import { Home } from './pages/Home';
import { Search } from './pages/Search';
import { Detail } from './pages/Detail';
import { Costs } from './pages/Costs';
import { CanIBuy } from './pages/CanIBuy';
import { TrustPage, TRUST_PAGES } from './pages/Trust';
import { NotFound } from './pages/NotFound';
import { DevUi } from './DevUi';
import { LiveCatalogueApp } from './LiveCatalogue';

function SamplePreviewRoutes() {
  const { path, navigate } = useHashRoute();
  const qIndex = path.indexOf('?');
  const route = qIndex === -1 ? path : path.slice(0, qIndex);
  const query = qIndex === -1 ? '' : path.slice(qIndex + 1);
  const seg = route.split('/').filter(Boolean);

  // Route changes should start at the top, like a real page load would.
  useEffect(() => { window.scrollTo(0, 0); }, [route]);

  let page: ReactNode;
  if (route === '/' || route === '') page = <Home navigate={navigate} />;
  else if (seg[0] === 'search') page = <Search query={new URLSearchParams(query)} navigate={navigate} />;
  else if (seg[0] === 'home' && seg[1]) {
    // Detail owns the unknown-id case with its own honest empty state.
    page = <Detail id={seg[1]} navigate={navigate} />;
  }
  else if (seg[0] === 'costs') page = <Costs />;
  else if (seg[0] === 'can-i-buy') page = <CanIBuy />;
  else if (seg[0] === 'dev' && seg[1] === 'ui') page = <DevUi navigate={navigate} />;
  else if (TRUST_PAGES[route.replace(/^\//, '')]) page = <TrustPage slug={route.replace(/^\//, '')} />;
  else page = <NotFound path={route} navigate={navigate} />;

  return (
    <div className="buyer">
      <Header navigate={navigate} />
      <div className="live-sample-notice" role="note">
        You are viewing the labelled sample design preview. <a href="/browse.html#/">Open the active catalogue</a>.
      </div>
      {page}
      <Footer navigate={navigate} />
      <MobileTabBar navigate={navigate} />
      <Compare onOpen={(id) => navigate(`/home/${id}`)} />
      <Toast />
    </div>
  );
}

export function BrowseApp() {
  const samplePreview = new URLSearchParams(window.location.search).get('preview') === 'sample';
  if (!samplePreview) return <LiveCatalogueApp />;
  return (
    <BuyerProvider>
      <SamplePreviewRoutes />
    </BuyerProvider>
  );
}
