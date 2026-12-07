import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const template = readFileSync(resolve('dist/web/index.html'), 'utf8');
if (!template.includes('<!--app-head-->') || !template.includes('<!--/app-head-->')) {
  throw new Error('Missing app-head marker in the built index.html.');
}
const { renderRoute } = await import(pathToFileURL(resolve('dist/server/entry-server.js')).href);

function writePage(htmlPath, head, body) {
  const html = template
    .replace(/<!--app-head-->[\s\S]*?<!--\/app-head-->/, `<!--app-head-->\n    ${head}\n    <!--/app-head-->`)
    .replace('<div id="root"></div>', `<div id="root">${body}</div>`);
  mkdirSync(resolve(htmlPath, '..'), { recursive: true });
  writeFileSync(resolve(htmlPath), html);
}

const routes = [
  ['/', 'dist/web/index.html'],
  ['/download', 'dist/web/download/index.html'],
  ['/terms', 'dist/web/terms/index.html'],
  ['/privacy', 'dist/web/privacy/index.html'],
];
for (const [route, file] of routes) {
  const rendered = renderRoute(route);
  writePage(file, rendered.head, rendered.html);
  console.log(`Prerendered ${route}`);
}

const studioHead = [
  '<title>Interactive demo · Bonsai</title>',
  '<meta name="description" content="Try Bonsai with sample profiles. Practice the Review, Queue, and Done flow without touching a real X account." />',
  '<link rel="canonical" href="https://bonsai-x.vercel.app/studio" />',
  '<meta property="og:title" content="Interactive demo · Bonsai" />',
  '<meta property="og:description" content="Try Bonsai with sample profiles. No real account is touched." />',
  '<meta property="og:url" content="https://bonsai-x.vercel.app/studio" />',
  '<meta property="og:image" content="https://bonsai-x.vercel.app/og-image.png" />',
  '<meta name="twitter:card" content="summary_large_image" />',
  '<meta name="twitter:image" content="https://bonsai-x.vercel.app/og-image.png" />',
  '<link rel="icon" href="/favicon.svg" type="image/svg+xml" />',
  '<script type="application/ld+json">' + JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: 'Bonsai interactive demo',
    url: 'https://bonsai-x.vercel.app/studio',
    description: 'Try the Bonsai side panel with sample profiles before touching a real X account.',
    isPartOf: { '@type': 'WebSite', name: 'Bonsai', url: 'https://bonsai-x.vercel.app/' },
  }) + '</script>',
].join('\n    ');
writePage('dist/web/studio/index.html', studioHead, '<main class="standalone-studio"><h1 class="sr-only">Bonsai interactive demo</h1><a class="studio-back" href="/">← back to bonsai</a></main>');

const notFoundHead = [
  '<title>Page not found · Bonsai</title>',
  '<meta name="robots" content="noindex" />',
  '<link rel="canonical" href="https://bonsai-x.vercel.app/" />',
  '<link rel="icon" href="/favicon.svg" type="image/svg+xml" />',
].join('\n    ');
writePage('dist/web/404.html', notFoundHead, '');
console.log('Prerender complete: 4 routes, studio shell, and 404.');
