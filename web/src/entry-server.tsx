import { renderToString } from 'react-dom/server';
import { Site } from './App';
import { headHtml, normalizeSitePath } from './seo';

export function renderRoute(path: string): { html: string; head: string } {
  const route = normalizeSitePath(path);
  return {
    html: renderToString(<Site path={route} />),
    head: headHtml(route),
  };
}
