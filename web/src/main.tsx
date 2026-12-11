import '@fontsource-variable/inter-tight';
import '@fontsource-variable/jetbrains-mono';
import './styles.css';
import { lazy, Suspense, type ReactNode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { Analytics } from '@vercel/analytics/react';
import { Landing } from './components/bonsai/Landing';
import { ScrambleText } from './components/bonsai/ScrambleText';
import { isLocalPreview, ROUTE_META, SITE_URL } from './site-content';
import { useSiteEffects } from './useSiteEffects';

const DownloadPage = lazy(() => import('./pages/DownloadPage').then(m => ({ default: m.DownloadPage })));
const TermsPage = lazy(() => import('./pages/TermsPage').then(m => ({ default: m.TermsPage })));
const PrivacyPage = lazy(() => import('./pages/PrivacyPage').then(m => ({ default: m.PrivacyPage })));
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

const path = location.pathname;
const container = document.getElementById('root')!;

function syncHead(route: string) {
  const key = (route in ROUTE_META ? route : '/') as keyof typeof ROUTE_META;
  const meta = ROUTE_META[key];
  const canonicalUrl = key === '/' ? `${SITE_URL}/` : `${SITE_URL}${key}`;
  const seo = { ...meta, canonical: canonicalUrl, image: `${SITE_URL}/og-image.png` };
  document.title = seo.title;
  const set = (selector: string, attribute: string, value: string) => {
    let node = document.head.querySelector<HTMLMetaElement>(selector);
    if (!node) {
      node = document.createElement('meta');
      const [key, name] = attribute.split('=');
      node.setAttribute(key!, name!);
      document.head.append(node);
    }
    node.setAttribute('content', value);
  };
  set('meta[name="description"]', 'name=description', seo.description);
  let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!canonical) { canonical = document.createElement('link'); canonical.rel = 'canonical'; document.head.append(canonical); }
  canonical.href = seo.canonical;
  set('meta[property="og:title"]', 'property=og:title', seo.title);
  set('meta[property="og:description"]', 'property=og:description', seo.description);
  set('meta[property="og:url"]', 'property=og:url', seo.canonical);
  set('meta[property="og:image"]', 'property=og:image', seo.image);
  set('meta[name="twitter:title"]', 'name=twitter:title', seo.title);
  set('meta[name="twitter:description"]', 'name=twitter:description', seo.description);
  set('meta[name="twitter:image"]', 'name=twitter:image', seo.image);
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
} else {
  document.title = 'Page not found · Bonsai';
  container.replaceChildren();
  createRoot(container).render(<Suspense fallback={null}><NotFound /></Suspense>);
}
