import '@fontsource-variable/inter-tight';
import '@fontsource-variable/jetbrains-mono';
import './styles.css';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { Analytics } from '@vercel/analytics/react';
import { Site, NotFound } from './App';
import { ScrambleText } from './components/bonsai/ScrambleText';
import { getRouteSeo } from './seo';
import { isLocalPreview } from './site-content';

const path = location.pathname;
const container = document.getElementById('root')!;

function syncHead(route: string) {
  const seo = getRouteSeo(route);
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
  void Promise.all([
    import('../../entrypoints/sidepanel/styles.css'),
    import('../../entrypoints/sidepanel/App'),
  ]).then(([, { App }]) => {
    createRoot(container).render(
      <main className="standalone-studio">
        <h1 className="sr-only">Bonsai interactive demo</h1>
        <a className="studio-back" href="/"><ScrambleText text="← back to bonsai" /></a>
        <App demo />
      </main>,
    );
  });
} else if (['/', '/download', '/terms', '/privacy'].includes(path)) {
  syncHead(path);
  // Cookieless Vercel Web Analytics, browser entry only. It stays off for local
  // previews, where the insights endpoint does not exist.
  const analytics = isLocalPreview() ? null : <Analytics />;
  const page = <><Site path={path} />{analytics}</>;
  const rendered = container.firstElementChild?.getAttribute('data-page');
  const expected = path === '/' ? 'home' : path.slice(1);
  if (container.hasChildNodes() && rendered === expected) hydrateRoot(container, page);
  else {
    container.replaceChildren();
    createRoot(container).render(page);
  }
} else {
  document.title = 'Page not found · Bonsai';
  container.replaceChildren();
  createRoot(container).render(<NotFound />);
}
