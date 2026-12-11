import { FAQS, INSTALL_STEPS, LIMITS, PROS, SAFETY_RULES } from './download-content';
import { getGuideBySlug, GUIDES, GUIDES_INDEX_META } from './guides-content';
import { GITHUB_URL, ISSUES_URL, LICENSE_URL, RELEASES_URL, ROUTE_META, SITE_URL, VERSION } from './site-content';

export type GuidePath = '/guides' | `/guides/${string}`;
export type SitePath = '/' | '/download' | '/terms' | '/privacy' | GuidePath;

export interface RouteSeo {
  title: string;
  description: string;
  canonical: string;
  image: string;
  ogType: 'website' | 'article';
  jsonLd: Record<string, unknown>[];
}

export function routeMeta(path: string): { title: string; description: string } {
  const route = normalizeSitePath(path);
  if (route === '/guides') {
    return { title: GUIDES_INDEX_META.title, description: GUIDES_INDEX_META.description };
  }
  if (route.startsWith('/guides/')) {
    const guide = getGuideBySlug(route.slice('/guides/'.length));
    if (guide) return { title: guide.title, description: guide.description };
  }
  return ROUTE_META[route as keyof typeof ROUTE_META] ?? ROUTE_META['/'];
}

export function normalizeSitePath(path: string): SitePath {
  const cleaned = path.replace(/\/+$/, '') || '/';
  if (cleaned === '/guides') return '/guides';
  if (cleaned.startsWith('/guides/')) {
    const slug = cleaned.slice('/guides/'.length);
    if (getGuideBySlug(slug)) return `/guides/${slug}`;
  }
  return (cleaned in ROUTE_META ? cleaned : '/') as SitePath;
}

export interface RouteHeadMeta {
  title: string;
  description: string;
  canonical: string;
  image: string;
}

export function getRouteHeadMeta(path: string): RouteHeadMeta {
  const route = normalizeSitePath(path);
  const meta = routeMeta(route);
  const canonical = route === '/' ? `${SITE_URL}/` : `${SITE_URL}${route}`;
  const image = `${SITE_URL}/og-image.png`;
  return { ...meta, canonical, image };
}

export function getRouteSeo(path: string): RouteSeo {
  const route = normalizeSitePath(path);
  const { title, description, canonical, image } = getRouteHeadMeta(route);
  const meta = { title, description };
  const jsonLd: Record<string, unknown>[] = [];
  let ogType: 'website' | 'article' = 'website';
  const iconUrl = `${SITE_URL}/favicon-192x192.png`;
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
    image: iconUrl,
    logo: iconUrl,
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
    jsonLd.push(
      app,
      {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: 'Bonsai',
        alternateName: ['Bonsai X Unfollow', 'Bonsai for X'],
        url: `${SITE_URL}/`,
        description: ROUTE_META['/'].description,
      },
      {
        '@context': 'https://schema.org',
        '@type': 'Organization',
        name: 'Bonsai',
        url: `${SITE_URL}/`,
        logo: iconUrl,
        image: iconUrl,
        sameAs: [GITHUB_URL],
      },
    );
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
  if (route === '/guides') {
    jsonLd.push(
      {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: meta.title,
        url: canonical,
        description: meta.description,
        isPartOf: { '@type': 'WebSite', name: 'Bonsai', url: `${SITE_URL}/` },
        hasPart: GUIDES.map(guide => ({
          '@type': 'Article',
          headline: guide.h1,
          url: `${SITE_URL}/guides/${guide.slug}`,
          datePublished: guide.publishedAt,
          dateModified: guide.updatedAt,
        })),
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
          { '@type': 'ListItem', position: 2, name: 'Guides', item: canonical },
        ],
      },
    );
  }
  if (route.startsWith('/guides/')) {
    const guide = getGuideBySlug(route.slice('/guides/'.length));
    if (guide) {
      ogType = 'article';
      jsonLd.push(
        {
          '@context': 'https://schema.org',
          '@type': 'Article',
          headline: guide.h1,
          description: guide.description,
          datePublished: guide.publishedAt,
          dateModified: guide.updatedAt,
          mainEntityOfPage: canonical,
          image,
          author: { '@type': 'Organization', name: 'Bonsai', url: `${SITE_URL}/` },
          publisher: {
            '@type': 'Organization',
            name: 'Bonsai',
            url: `${SITE_URL}/`,
            logo: { '@type': 'ImageObject', url: iconUrl },
          },
        },
        {
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
            { '@type': 'ListItem', position: 2, name: 'Guides', item: `${SITE_URL}/guides` },
            { '@type': 'ListItem', position: 3, name: guide.category, item: canonical },
          ],
        },
        {
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: guide.faqs.map(faq => ({
            '@type': 'Question',
            name: faq.question,
            acceptedAnswer: { '@type': 'Answer', text: faq.answer },
          })),
        },
      );
    }
  }
  return { ...meta, canonical, image, ogType, jsonLd };
}

export function headHtml(path: string): string {
  const seo = getRouteSeo(path);
  const tags = [
    `<title>${escapeHtml(seo.title)}</title>`,
    `<meta name="description" content="${escapeAttr(seo.description)}" />`,
    `<link rel="canonical" href="${seo.canonical}" />`,
    `<meta property="og:type" content="${seo.ogType}" />`,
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
    `<link rel="icon" href="/favicon.ico" sizes="48x48" />`,
    `<link rel="icon" type="image/png" href="/favicon-96x96.png" sizes="96x96" />`,
    `<link rel="icon" type="image/png" href="/favicon-192x192.png" sizes="192x192" />`,
    `<link rel="apple-touch-icon" href="/apple-touch-icon.png" sizes="180x180" />`,
    ...seo.jsonLd.map(value => `<script type="application/ld+json">${JSON.stringify(value).replaceAll('<', '\\u003c')}</script>`),
  ];
  return tags.join('\n    ');
}

export function buildLlmsFull(): string {
  return [
    '# Bonsai',
    '',
    '> Local-first Chrome side-panel extension for curating your X following list with the AI you already use, trimming slowly at a human pace while locking mutuals.',
    '',
    `Version: ${VERSION} · License: FSL-1.1-MIT (converts to MIT two years after each release)`,
    '',
    '## Overview',
    '',
    'Bonsai is a free, local-first Chrome side-panel extension for desktop Chromium browsers (Chrome, Brave, Edge, and Arc). It reads profile details X has already loaded in your logged-in browser tab, helps you sort accounts into Keep, Cut, or Lock with any AI chat you already pay for, and slowly trims only the accounts you explicitly approve.',
    '',
    '## How It Works',
    '',
    '1. Add Bonsai: download the ZIP archive, unzip it, and load it into Chrome with no signup, card, or password.',
    '2. Scan your list: open `x.com/following` and press Scan. Mutual followers who follow you back are locked safe automatically.',
    '3. Let AI sort the noise: copy the profile list into your preferred AI assistant or connect an optional personal key, then review any unsure suggestions in seconds.',
    '4. Unfollow slowly: Bonsai trims 8 to 10 approved accounts an hour during active daytime hours and pauses for breaks like a human.',
    '',
    '## Safety & Rate Pacing',
    '',
    ...SAFETY_RULES.map(([title, body]) => `- **${title}**: ${body}`),
    '',
    '### Strengths',
    '',
    ...PROS.map(item => `- ${item}`),
    '',
    '### Current Limitations',
    '',
    ...LIMITS.map(item => `- ${item}`),
    '',
    '## Local-First Privacy Architecture',
    '',
    '- Profiles, bios, follower counts, decisions, and undo history remain inside Chrome local storage on your computer.',
    '- Bonsai has no user account, no cloud sync server, no background download pings, and no automatic crash telemetry.',
    '- The extension observes profiles X already loaded in your active session and makes zero extra X profile requests.',
    '- Bug reports are opt-in only: Bonsai strips handles, profile links, email addresses, and bio text, and shows the full sanitized preview before you decide whether to send.',
    '- The Bonsai website uses zero advertising or tracking cookies, stores only your sound mute preference locally, and uses cookieless aggregate page counts.',
    '',
    '## Supported AI Models',
    '',
    '- Copy-and-paste workflow: ChatGPT, Claude, Gemini, Grok, DeepSeek, or any chat interface you already use.',
    '- Optional direct key mode: connect your own API key in Settings so your browser talks directly to your chosen AI provider with no Bonsai proxy.',
    '',
    '## Chrome Installation Steps',
    '',
    ...INSTALL_STEPS.map((step, index) => `${index + 1}. **${step.title}**: ${step.body}`),
    '',
    '## Guides',
    '',
    `- [All Guides](${SITE_URL}/guides): Practical notes on X unfollow safety, feed decay, free 2026 alternatives, OAuth security, and following triage.`,
    ...GUIDES.map(guide => `- [${guide.h1}](${SITE_URL}/guides/${guide.slug}): ${guide.shortAnswer}`),
    '',
    '## Full FAQs',
    '',
    ...FAQS.flatMap(faq => [`### ${faq.question}`, '', faq.answer, '']),
    '## Official Links',
    '',
    `- [Bonsai Home](${SITE_URL}/): Product overview, interactive hero preview, safety architecture, and license details.`,
    `- [Download Bonsai](${SITE_URL}/download): Direct ZIP download (v${VERSION}), checksum verification, install steps, and FAQs.`,
    `- [Guides](${SITE_URL}/guides): Practical X cleanup, rate-limit safety, and extension privacy guides.`,
    `- [Interactive Studio Demo](${SITE_URL}/studio): Try Review, Queue, and Done tabs in practice mode with sample profiles.`,
    `- [Privacy Policy](${SITE_URL}/privacy): Local storage guarantees, zero tracking cookies, and opt-in bug reporting details.`,
    `- [Terms of Use](${SITE_URL}/terms): Plain-English personal-use terms under FSL-1.1-MIT.`,
    `- [Download Metadata](${SITE_URL}/download-meta.json): Machine-readable release version, filename, byte size, and SHA-256 checksum.`,
    `- [XML Sitemap](${SITE_URL}/sitemap.xml): Canonical URL index for public routes.`,
    `- [Summary Reference (llms.txt)](${SITE_URL}/llms.txt): Concise index for AI assistants and agents.`,
    `- [Full Documentation (llms-full.txt)](${SITE_URL}/llms-full.txt): Complete single-file reference compiled from site content.`,
    `- [GitHub Repository](${GITHUB_URL}): Source code and project documentation.`,
    `- [GitHub Releases](${RELEASES_URL}): Versioned Chrome extension archives and checksums.`,
    `- [GitHub Issues](${ISSUES_URL}): Bug reports and privacy questions.`,
    `- [License (FSL-1.1-MIT)](${LICENSE_URL}): Functional Source License 1.1 with two-year conversion to MIT.`,
    '',
  ].join('\n');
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
