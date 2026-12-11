import '@fontsource-variable/inter-tight';
import '@fontsource-variable/jetbrains-mono';
import './styles.css';
import { lazy, Suspense, type ReactNode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { Analytics } from '@vercel/analytics/react';
import { Landing } from './components/bonsai/Landing';
import { ScrambleText } from './components/bonsai/ScrambleText';
import { applyHeadMeta } from './head-sync';
import { isLocalPreview, ROUTE_META, SITE_URL } from './site-content';
import { useSiteEffects } from './useSiteEffects';

const DownloadPage = lazy(() => import('./pages/DownloadPage').then(m => ({ default: m.DownloadPage })));
const TermsPage = lazy(() => import('./pages/TermsPage').then(m => ({ default: m.TermsPage })));
const PrivacyPage = lazy(() => import('./pages/PrivacyPage').then(m => ({ default: m.PrivacyPage })));
const GuidesIndexPage = lazy(() => import('./pages/GuidesIndexPage').then(m => ({ default: m.GuidesIndexPage })));
const GuideDetailPage = lazy(() => import('./pages/GuideDetailPage').then(m => ({ default: m.GuideDetailPage })));
const NotFound = lazy(() => import('./pages/NotFoundPage').then(m => ({ default: m.NotFound })));
const StudioPage = lazy(async () => {
  const [, { App }] = await Promise.all([
    import('../../entrypoints/sidepanel/styles.css'),
    import('../../entrypoints/sidepanel/App'),
  ]);
  return {
    default: function StudioView() {
      return (
        <main className="standalone-studio">
          <h1 className="sr-only">Bonsai interactive demo</h1>
          <a className="studio-back" href="/"><ScrambleText text="← back to bonsai" /></a>
          <App demo />
        </main>
      );
    },
  };
});

function SiteFrame({ children }: { children: ReactNode }) {
  useSiteEffects();
  return <>{children}</>;
}

const path = location.pathname.replace(/\/+$/, '') || '/';
const container = document.getElementById('root')!;

function syncHead(route: string) {
  const key = (route in ROUTE_META ? route : '/') as keyof typeof ROUTE_META;
  const meta = ROUTE_META[key];
  const canonicalUrl = key === '/' ? `${SITE_URL}/` : `${SITE_URL}${key}`;
  applyHeadMeta({ ...meta, canonical: canonicalUrl, image: `${SITE_URL}/og-image.png` });
}

if (path === '/studio') {
  document.title = 'Interactive demo · Bonsai';
  const fallback = (
    <main className="standalone-studio">
      <h1 className="sr-only">Bonsai interactive demo</h1>
      <a className="studio-back" href="/">← back to bonsai</a>
    </main>
  );
  createRoot(container).render(<Suspense fallback={fallback}><StudioPage /></Suspense>);
} else if (path === '/') {
  syncHead(path);
  // Cookieless Vercel Web Analytics, browser entry only. It stays off for local
  // previews, where the insights endpoint does not exist.
  const analytics = isLocalPreview() ? null : <Analytics />;
  const page = <><SiteFrame><Landing /></SiteFrame>{analytics}</>;
  const rendered = container.firstElementChild?.getAttribute('data-page');
  if (container.hasChildNodes() && rendered === 'home') hydrateRoot(container, page);
  else {
    container.replaceChildren();
    createRoot(container).render(page);
  }
} else if (path === '/download' || path === '/terms' || path === '/privacy') {
  syncHead(path);
  const analytics = isLocalPreview() ? null : <Analytics />;
  const RoutePage = path === '/download' ? DownloadPage : path === '/terms' ? TermsPage : PrivacyPage;
  const page = <><SiteFrame><Suspense fallback={null}><RoutePage /></Suspense></SiteFrame>{analytics}</>;
  const rendered = container.firstElementChild?.getAttribute('data-page');
  const expected = path.slice(1);
  if (container.hasChildNodes() && rendered === expected) hydrateRoot(container, page);
  else {
    container.replaceChildren();
    createRoot(container).render(page);
  }
} else if (path === '/guides') {
  const analytics = isLocalPreview() ? null : <Analytics />;
  const page = <><SiteFrame><Suspense fallback={null}><GuidesIndexPage /></Suspense></SiteFrame>{analytics}</>;
  const rendered = container.firstElementChild?.getAttribute('data-page');
  if (container.hasChildNodes() && rendered === 'guides') hydrateRoot(container, page);
  else {
    container.replaceChildren();
    createRoot(container).render(page);
  }
} else if (/^\/guides\/[^/]+$/.test(path)) {
  const slug = path.slice('/guides/'.length);
  const analytics = isLocalPreview() ? null : <Analytics />;
  const page = <><SiteFrame><Suspense fallback={null}><GuideDetailPage slug={slug} /></Suspense></SiteFrame>{analytics}</>;
  const rendered = container.firstElementChild?.getAttribute('data-page');
  if (container.hasChildNodes() && rendered === `guide-${slug}`) hydrateRoot(container, page);
  else {
    container.replaceChildren();
    createRoot(container).render(page);
  }
} else {
  document.title = 'Page not found · Bonsai';
  container.replaceChildren();
  createRoot(container).render(<Suspense fallback={null}><NotFound /></Suspense>);
}
