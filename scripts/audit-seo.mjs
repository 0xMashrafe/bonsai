import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const BASE_URL = (process.env.SEO_AUDIT_BASE_URL ?? 'https://bonsai-x.vercel.app').replace(/\/+$/, '');
const TIMEOUT_MS = 15_000;

function loadGuideRoutes() {
  const source = readFileSync(resolve('web/src/guides-content.ts'), 'utf8');
  return [...source.matchAll(/^\s*slug:\s*'([a-z0-9-]+)'/gm)].map(match => `/guides/${match[1]}`);
}

const GUIDE_ROUTES = loadGuideRoutes();
const ROUTES = ['/', '/download', '/guides', ...GUIDE_ROUTES, '/studio', '/privacy', '/terms'];

function decodeHtml(value) {
  return value
    .replaceAll('&amp;', '&')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'")
    .replaceAll('&#x27;', "'");
}

function parseAttrs(tag) {
  const attrs = {};
  for (const match of tag.matchAll(/([a-zA-Z0-9:-]+)\s*=\s*"([^"]*)"/g)) {
    attrs[match[1].toLowerCase()] = decodeHtml(match[2]);
  }
  return attrs;
}

function findMeta(html, key, value) {
  for (const match of html.matchAll(/<meta\b[^>]*>/gi)) {
    const attrs = parseAttrs(match[0]);
    if (attrs[key]?.toLowerCase() === value.toLowerCase()) return attrs.content ?? '';
  }
  return '';
}

function findCanonical(html) {
  for (const match of html.matchAll(/<link\b[^>]*>/gi)) {
    const attrs = parseAttrs(match[0]);
    if (attrs.rel?.toLowerCase() === 'canonical') return attrs.href ?? '';
  }
  return '';
}

function extractTitle(html) {
  const match = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  return match ? decodeHtml(match[1].trim()) : '';
}

function extractJsonLd(html) {
  const blocks = [];
  for (const match of html.matchAll(/<script\b[^>]*type\s*=\s*"application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)) {
    blocks.push(match[1].trim());
  }
  return blocks;
}

async function fetchWithTimeout(url, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function run() {
  const rows = [];
  const warnings = [];
  const titles = new Map();
  const descriptions = new Map();
  const ogImages = new Set();

  const record = (ok, check, detail) => {
    rows.push({ status: ok ? 'PASS' : 'FAIL', check, detail });
  };

  for (const route of ROUTES) {
    const url = `${BASE_URL}${route}`;
    const expectedCanonical = route === '/' ? `${BASE_URL}/` : `${BASE_URL}${route}`;
    try {
      const response = await fetchWithTimeout(url);
      const html = await response.text();
      if (response.status !== 200) {
        record(false, `GET ${route}`, `HTTP ${response.status}`);
        continue;
      }

      const title = extractTitle(html);
      const description = findMeta(html, 'name', 'description');
      const canonical = findCanonical(html);

      if (title.length > 65) warnings.push(`Title on ${route} exceeds 65 chars (${title.length}): "${title}"`);
      if (title) titles.set(route, title);
      if (description) descriptions.set(route, description);

      const headOk = Boolean(title) && Boolean(description) && canonical === expectedCanonical;
      record(headOk, `Route ${route}`, `HTTP 200 | title(${title.length}) | canonical=${canonical === expectedCanonical ? 'ok' : canonical || 'missing'}`);

      const isGuideIndex = route === '/guides';
      const isGuideDetail = route.startsWith('/guides/');
      if (route === '/' || route === '/download' || isGuideIndex || isGuideDetail) {
        const rawBlocks = extractJsonLd(html);
        const parsed = [];
        let validJson = rawBlocks.length > 0;
        for (const raw of rawBlocks) {
          try {
            const obj = JSON.parse(raw);
            if (!obj['@context'] || !obj['@type']) validJson = false;
            parsed.push(obj);
          } catch {
            validJson = false;
          }
        }
        const types = parsed.map(item => item['@type']);
        let schemaOk = validJson;

        if (route === '/' || route === '/download') {
          const software = parsed.find(item => item['@type'] === 'SoftwareApplication');
          const softwareOk = Boolean(software && software.name && software.url && software.offers && Array.isArray(software.featureList) && software.featureList.length > 0);
          schemaOk = schemaOk && softwareOk;
          if (route === '/') {
            const website = parsed.find(item => item['@type'] === 'WebSite');
            const org = parsed.find(item => item['@type'] === 'Organization');
            const siteOk = Boolean(website && website.name === 'Bonsai' && Array.isArray(website.alternateName) && website.alternateName.length >= 2);
            const orgOk = Boolean(org && org.name === 'Bonsai' && typeof org.logo === 'string' && org.logo.endsWith('/favicon-192x192.png'));
            const appLogoOk = Boolean(software && typeof software.logo === 'string' && software.logo.endsWith('/favicon-192x192.png'));
            schemaOk = schemaOk && siteOk && orgOk && appLogoOk;
          }
          if (route === '/download') {
            const faq = parsed.find(item => item['@type'] === 'FAQPage');
            const howTo = parsed.find(item => item['@type'] === 'HowTo');
            const faqOk = Boolean(faq && Array.isArray(faq.mainEntity) && faq.mainEntity.length > 0 && faq.mainEntity.every(q => q.name && q.acceptedAnswer?.text));
            const howToOk = Boolean(howTo && howTo.name && Array.isArray(howTo.step) && howTo.step.length > 0);
            schemaOk = schemaOk && faqOk && howToOk;
          }
        } else if (isGuideIndex) {
          const collection = parsed.find(item => item['@type'] === 'CollectionPage');
          const breadcrumb = parsed.find(item => item['@type'] === 'BreadcrumbList');
          const colOk = Boolean(collection && collection.name && collection.url && Array.isArray(collection.hasPart) && collection.hasPart.length >= GUIDE_ROUTES.length);
          const crumbOk = Boolean(breadcrumb && Array.isArray(breadcrumb.itemListElement) && breadcrumb.itemListElement.length >= 2);
          schemaOk = schemaOk && colOk && crumbOk;
        } else if (isGuideDetail) {
          const article = parsed.find(item => item['@type'] === 'Article');
          const breadcrumb = parsed.find(item => item['@type'] === 'BreadcrumbList');
          const faq = parsed.find(item => item['@type'] === 'FAQPage');
          const articleOk = Boolean(article && article.headline && article.description && article.datePublished && article.dateModified);
          const crumbOk = Boolean(breadcrumb && Array.isArray(breadcrumb.itemListElement) && breadcrumb.itemListElement.length >= 3);
          const faqOk = Boolean(faq && Array.isArray(faq.mainEntity) && faq.mainEntity.length >= 3 && faq.mainEntity.every(q => q.name && q.acceptedAnswer?.text));
          schemaOk = schemaOk && articleOk && crumbOk && faqOk;
        }
        record(schemaOk, `JSON-LD ${route}`, `types=[${types.join(', ')}]`);

        const ogTitle = findMeta(html, 'property', 'og:title');
        const ogDescription = findMeta(html, 'property', 'og:description');
        const ogUrl = findMeta(html, 'property', 'og:url');
        const ogImage = findMeta(html, 'property', 'og:image');
        const twitterCard = findMeta(html, 'name', 'twitter:card');
        if (ogImage) ogImages.add(ogImage);
        const socialOk = Boolean(ogTitle && ogDescription && ogUrl && ogImage && twitterCard);
        record(socialOk, `OG/X ${route}`, `card=${twitterCard || 'missing'} | og:image=${ogImage ? 'ok' : 'missing'}`);
      }
    } catch (error) {
      record(false, `GET ${route}`, error instanceof Error ? error.message : String(error));
    }
  }

  const uniqueTitles = new Set(titles.values()).size === ROUTES.length;
  record(uniqueTitles, 'Unique <title>', `${new Set(titles.values()).size}/${ROUTES.length} unique`);

  const uniqueDescriptions = new Set(descriptions.values()).size === ROUTES.length;
  record(uniqueDescriptions, 'Unique meta description', `${new Set(descriptions.values()).size}/${ROUTES.length} unique`);

  for (const imageUrl of ogImages) {
    const resolved = imageUrl.startsWith('http') ? imageUrl : `${BASE_URL}${imageUrl}`;
    try {
      const response = await fetchWithTimeout(resolved);
      const buffer = await response.arrayBuffer();
      const contentType = response.headers.get('content-type') ?? '';
      const ok = response.status === 200 && /^image\//i.test(contentType) && buffer.byteLength > 0;
      record(ok, `OG image ${resolved}`, `HTTP ${response.status} | ${contentType || 'no-type'} | ${buffer.byteLength} B`);
    } catch (error) {
      record(false, `OG image ${resolved}`, error instanceof Error ? error.message : String(error));
    }
  }
  if (ogImages.size === 0) record(false, 'OG image check', 'no og:image URL discovered');

  const faviconPaths = ['/favicon.ico', '/favicon-48x48.png', '/favicon-96x96.png', '/favicon-192x192.png', '/apple-touch-icon.png'];
  for (const path of faviconPaths) {
    const url = `${BASE_URL}${path}`;
    try {
      const response = await fetchWithTimeout(url);
      const buffer = await response.arrayBuffer();
      const contentType = response.headers.get('content-type') ?? '';
      const ok = response.status === 200 && /^image\//i.test(contentType) && buffer.byteLength > 0;
      record(ok, `Favicon ${path}`, `HTTP ${response.status} | ${contentType || 'no-type'} | ${buffer.byteLength} B`);
    } catch (error) {
      record(false, `Favicon ${path}`, error instanceof Error ? error.message : String(error));
    }
  }

  const staticChecks = [
    { path: '/robots.txt', method: 'GET', validate: text => text.includes('Sitemap:') && text.includes('Googlebot-Image') },
    { path: '/sitemap.xml', method: 'GET', validate: text => text.includes('<urlset') && ROUTES.every(route => text.includes(`${BASE_URL}${route}`)) },
    { path: '/llms.txt', method: 'GET', validate: text => /^# Bonsai\b/m.test(text) && text.includes('/llms-full.txt') && text.includes('/guides') },
    { path: '/llms-full.txt', method: 'GET', validate: text => /^# Bonsai\b/m.test(text) && text.includes('## Full FAQs') && text.includes('## Guides') && GUIDE_ROUTES.every(route => text.includes(route)) },
    { path: '/download-meta.json', method: 'GET', validate: text => { const meta = JSON.parse(text); return Boolean(meta.version && /^[a-f0-9]{64}$/.test(meta.sha256)); } },
    { path: '/downloads/bonsai-chrome.zip', method: 'HEAD', validate: (_, res) => Number(res.headers.get('content-length') ?? '0') > 0 },
  ];

  for (const item of staticChecks) {
    const url = `${BASE_URL}${item.path}`;
    try {
      const response = await fetchWithTimeout(url, { method: item.method });
      const text = item.method === 'HEAD' ? '' : await response.text();
      let valid = response.status === 200;
      if (valid) {
        try { valid = Boolean(item.validate(text, response)); } catch { valid = false; }
      }
      const len = response.headers.get('content-length') ?? (text ? `${text.length} B` : '0 B');
      record(valid, `${item.method} ${item.path}`, `HTTP ${response.status} | ${len}`);
    } catch (error) {
      record(false, `${item.method} ${item.path}`, error instanceof Error ? error.message : String(error));
    }
  }

  console.log(`\nSEO Audit for ${BASE_URL}\n`);
  const checkWidth = Math.max(...rows.map(r => r.check.length), 10);
  for (const row of rows) {
    console.log(`${row.status.padEnd(5)} ${row.check.padEnd(checkWidth)}  ${row.detail}`);
  }
  if (warnings.length) {
    console.log('\nWarnings:');
    for (const warning of warnings) console.log(`WARN  ${warning}`);
  }

  const failures = rows.filter(r => r.status === 'FAIL').length;
  console.log(`\nSummary: ${rows.length - failures}/${rows.length} checks passed${warnings.length ? ` (${warnings.length} warning)` : ''}.`);
  if (failures > 0) process.exitCode = 1;
}

run().catch(error => {
  console.error(`FAIL  ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
});
