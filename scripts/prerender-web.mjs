import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const rawTemplate = readFileSync(resolve('dist/web/index.html'), 'utf8');
if (!rawTemplate.includes('<!--app-head-->') || !rawTemplate.includes('<!--/app-head-->')) {
  throw new Error('Missing app-head marker in the built index.html.');
}

const cssLinkMatch = rawTemplate.match(/<link\s+rel="stylesheet"[^>]*href="(\/assets\/[^"]+\.css)"[^>]*>/);
if (!cssLinkMatch) {
  throw new Error('Missing compiled stylesheet link in dist/web/index.html.');
}
const cssHref = cssLinkMatch[1];
const compiledCss = readFileSync(resolve('dist/web', cssHref.slice(1)), 'utf8')
  .replace(/url\((["']?)\.\/([^)"']+)\1\)/g, 'url(/assets/$2)')
  .replace(/<\/style/gi, '<\\/style');

const assetFiles = readdirSync(resolve('dist/web/assets'));
const primaryFonts = [
  assetFiles.find(file => /^inter-tight-latin-wght-normal-.*\.woff2$/.test(file)),
  assetFiles.find(file => /^jetbrains-mono-latin-wght-normal-.*\.woff2$/.test(file)),
].filter(Boolean);
if (primaryFonts.length !== 2) {
  throw new Error(`Expected primary Inter Tight and JetBrains Mono woff2 assets, found: ${primaryFonts.join(', ')}`);
}
const fontPreloads = primaryFonts
  .map(file => `<link rel="preload" as="font" type="font/woff2" href="/assets/${file}" crossorigin />`)
  .join('\n    ');

const template = rawTemplate.replace(
  cssLinkMatch[0],
  `${fontPreloads}\n    <style>${compiledCss}</style>`,
);

const { renderRoute, buildLlmsFull, GUIDE_SLUGS } = await import(pathToFileURL(resolve('dist/server/entry-server.js')).href);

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
  ['/guides', 'dist/web/guides/index.html'],
  ...GUIDE_SLUGS.map(slug => [`/guides/${slug}`, `dist/web/guides/${slug}/index.html`]),
];
for (const [route, file] of routes) {
  const rendered = renderRoute(route);
  writePage(file, rendered.head, rendered.html);
  console.log(`Prerendered ${route}`);
}

const FAVICON_TAGS = [
  '<link rel="icon" href="/favicon.ico" sizes="48x48" />',
  '<link rel="icon" type="image/png" href="/favicon-96x96.png" sizes="96x96" />',
  '<link rel="icon" type="image/png" href="/favicon-192x192.png" sizes="192x192" />',
  '<link rel="apple-touch-icon" href="/apple-touch-icon.png" sizes="180x180" />',
];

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
  ...FAVICON_TAGS,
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
  ...FAVICON_TAGS,
].join('\n    ');
writePage('dist/web/404.html', notFoundHead, '');

const llmsFull = buildLlmsFull();
writeFileSync(resolve('dist/web/llms-full.txt'), llmsFull);
writeFileSync(resolve('web/public/llms-full.txt'), llmsFull);
console.log(`Prerender complete: ${routes.length} routes, studio shell, 404, and llms-full.txt.`);
