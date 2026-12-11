import { FAQS } from './download-content';
import { GITHUB_URL, LICENSE_URL, ROUTE_META, SITE_URL, VERSION } from './site-content';

export type SitePath = '/' | '/download' | '/terms' | '/privacy';

export interface RouteSeo {
  title: string;
  description: string;
  canonical: string;
  image: string;
  jsonLd: Record<string, unknown>[];
}

export function routeMeta(path: string): { title: string; description: string } {
  return ROUTE_META[path as SitePath] ?? ROUTE_META['/'];
}

export function normalizeSitePath(path: string): SitePath {
  return (path in ROUTE_META ? path : '/') as SitePath;
}

export interface RouteHeadMeta {
  title: string;
  description: string;
  canonical: string;
  image: string;
}

export function getRouteHeadMeta(path: string): RouteHeadMeta {
  const route = normalizeSitePath(path);
  const meta = ROUTE_META[route];
  const canonical = route === '/' ? `${SITE_URL}/` : `${SITE_URL}${route}`;
  const image = `${SITE_URL}/og-image.png`;
  return { ...meta, canonical, image };
}

export function getRouteSeo(path: string): RouteSeo {
  const route = normalizeSitePath(path);
  const { title, description, canonical, image } = getRouteHeadMeta(route);
  const meta = { title, description };
  const jsonLd: Record<string, unknown>[] = [];
  const app = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'Bonsai',
    applicationCategory: 'BrowserApplication',
    operatingSystem: 'Chrome, Brave, Edge, Arc',
    softwareVersion: VERSION,
    description: ROUTE_META['/'].description,
    url: `${SITE_URL}/`,
    downloadUrl: `${SITE_URL}/download`,
    license: LICENSE_URL,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    featureList: [
      'Local-first X following cleanup',
      'Slow human pace and mutual protection',
      'Fourteen-day cleaning tracker',
      'Works with the AI you already use',
    ],
  };
  if (route === '/') {
    jsonLd.push(app, {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: 'Bonsai',
      url: `${SITE_URL}/`,
      description: ROUTE_META['/'].description,
    });
  }
  if (route === '/download') {
    jsonLd.push(app, {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: FAQS.map(faq => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: { '@type': 'Answer', text: faq.answer },
      })),
    }, {
      '@context': 'https://schema.org',
      '@type': 'HowTo',
      name: 'Install Bonsai in Chrome',
      totalTime: 'PT1M',
      step: [
        { '@type': 'HowToStep', name: 'Unzip the download', text: 'Unzip bonsai-chrome.zip into a folder you can keep.' },
        { '@type': 'HowToStep', name: 'Open extensions', text: 'Open chrome://extensions and turn on Developer mode.' },
        { '@type': 'HowToStep', name: 'Load the folder', text: 'Choose Load unpacked and select the unzipped Bonsai folder.' },
      ],
    });
  }
  if (route === '/terms' || route === '/privacy') {
    jsonLd.push({
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: meta.title,
      url: canonical,
      description: meta.description,
      isPartOf: { '@type': 'WebSite', name: 'Bonsai', url: `${SITE_URL}/` },
    });
  }
  return { ...meta, canonical, image, jsonLd };
}

export function headHtml(path: string): string {
  const seo = getRouteSeo(path);
  const tags = [
    `<title>${escapeHtml(seo.title)}</title>`,
    `<meta name="description" content="${escapeAttr(seo.description)}" />`,
    `<link rel="canonical" href="${seo.canonical}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="Bonsai" />`,
    `<meta property="og:title" content="${escapeAttr(seo.title)}" />`,
    `<meta property="og:description" content="${escapeAttr(seo.description)}" />`,
    `<meta property="og:url" content="${seo.canonical}" />`,
    `<meta property="og:image" content="${seo.image}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${escapeAttr(seo.title)}" />`,
    `<meta name="twitter:description" content="${escapeAttr(seo.description)}" />`,
    `<meta name="twitter:image" content="${seo.image}" />`,
    `<link rel="icon" href="/favicon.svg" type="image/svg+xml" />`,
    ...seo.jsonLd.map(value => `<script type="application/ld+json">${JSON.stringify(value).replaceAll('<', '\\u003c')}</script>`),
  ];
  return tags.join('\n    ');
}

export function githubUrl(): string {
  return GITHUB_URL;
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>]/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[char]!);
}

function escapeAttr(value: string): string {
  return escapeHtml(value).replaceAll('"', '&quot;');
}
