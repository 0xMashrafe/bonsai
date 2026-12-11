import { Suspense } from 'react';
import { renderToString } from 'react-dom/server';
import { Site } from './App';
import { GUIDE_SLUGS } from './guides-content';
import { buildLlmsFull, headHtml, normalizeSitePath } from './seo';

export { buildLlmsFull, GUIDE_SLUGS };

export function renderRoute(path: string): { html: string; head: string } {
  const route = normalizeSitePath(path);
  const element = route === '/' ? <Site path={route} /> : <Suspense fallback={null}><Site path={route} /></Suspense>;
  return {
    html: renderToString(element),
    head: headHtml(route),
  };
}
