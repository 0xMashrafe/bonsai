import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { buildLlmsFull, getRouteSeo, headHtml } from '../web/src/seo';
import { FAQS, INSTALL_STEPS } from '../web/src/download-content';
import { GUIDES, GUIDES_INDEX_META } from '../web/src/guides-content';

const BANNED_JARGON = /\b(graphql|manifest|json|dom|byok|dry-run|circuit breaker)\b/i;

describe('SEO and discovery metadata', () => {
  it('uses exact production canonicals, social images, and Google-compliant favicon tags', () => {
    const homeSeo = getRouteSeo('/');
    const downloadSeo = getRouteSeo('/download');
    expect(homeSeo.title).toBe('Unfollow Inactive X (Twitter) Accounts Safely · Bonsai');
    expect(homeSeo.title.length).toBeLessThanOrEqual(65);
    expect(homeSeo.description.length).toBeGreaterThanOrEqual(120);
    expect(homeSeo.description.length).toBeLessThanOrEqual(160);
    expect(downloadSeo.title).toBe('Download Bonsai · Free X (Twitter) Unfollow Extension');
    expect(downloadSeo.title.length).toBeLessThanOrEqual(65);
    expect(downloadSeo.description.length).toBeGreaterThanOrEqual(120);
    expect(downloadSeo.description.length).toBeLessThanOrEqual(160);

    expect(homeSeo.canonical).toBe('https://bonsai-x.vercel.app/');
    expect(downloadSeo.canonical).toBe('https://bonsai-x.vercel.app/download');
    expect(getRouteSeo('/privacy').image).toBe('https://bonsai-x.vercel.app/og-image.png');
    expect(getRouteSeo('/guides').canonical).toBe('https://bonsai-x.vercel.app/guides');
    for (const guide of GUIDES) {
      expect(getRouteSeo(`/guides/${guide.slug}`).canonical).toBe(`https://bonsai-x.vercel.app/guides/${guide.slug}`);
      expect(headHtml(`/guides/${guide.slug}`)).toContain('property="og:type" content="article"');
    }
    const homeHead = headHtml('/');
    expect(homeHead).toContain('<link rel="icon" href="/favicon.ico" sizes="48x48" />');
    expect(homeHead).toContain('<link rel="icon" type="image/png" href="/favicon-96x96.png" sizes="96x96" />');
    expect(homeHead).toContain('<link rel="icon" type="image/png" href="/favicon-192x192.png" sizes="192x192" />');
    expect(homeHead).toContain('<link rel="apple-touch-icon" href="/apple-touch-icon.png" sizes="180x180" />');
    expect(headHtml('/download')).toContain('application/ld+json');
  });

  it('emits SoftwareApplication, WebSite, Organization, FAQPage, HowTo, CollectionPage, Article, and BreadcrumbList schemas', () => {
    const homeSeo = getRouteSeo('/');
    const home = homeSeo.jsonLd.map(value => value['@type']);
    const download = getRouteSeo('/download').jsonLd.map(value => value['@type']);
    expect(home).toEqual(expect.arrayContaining(['SoftwareApplication', 'WebSite', 'Organization']));

    const website = homeSeo.jsonLd.find(value => value['@type'] === 'WebSite') as Record<string, unknown>;
    expect(website.name).toBe('Bonsai');
    expect(website.alternateName).toEqual(['Bonsai X Unfollow', 'Bonsai for X']);

    const org = homeSeo.jsonLd.find(value => value['@type'] === 'Organization') as Record<string, unknown>;
    expect(org.logo).toBe('https://bonsai-x.vercel.app/favicon-192x192.png');

    const app = homeSeo.jsonLd.find(value => value['@type'] === 'SoftwareApplication') as Record<string, unknown>;
    expect(app.logo).toBe('https://bonsai-x.vercel.app/favicon-192x192.png');
    expect(app.image).toBe('https://bonsai-x.vercel.app/favicon-192x192.png');

    expect(download).toEqual(expect.arrayContaining(['SoftwareApplication', 'FAQPage', 'HowTo']));
    const faq = getRouteSeo('/download').jsonLd.find(value => value['@type'] === 'FAQPage') as { mainEntity: unknown[] };
    expect(faq.mainEntity).toHaveLength(FAQS.length);
    expect(FAQS.length).toBeGreaterThanOrEqual(8);

    const guidesIndex = getRouteSeo('/guides').jsonLd.map(value => value['@type']);
    expect(guidesIndex).toEqual(expect.arrayContaining(['CollectionPage', 'BreadcrumbList']));

    for (const guide of GUIDES) {
      const seo = getRouteSeo(`/guides/${guide.slug}`);
      const types = seo.jsonLd.map(value => value['@type']);
      expect(types).toEqual(expect.arrayContaining(['Article', 'BreadcrumbList', 'FAQPage']));

      const article = seo.jsonLd.find(value => value['@type'] === 'Article') as Record<string, unknown>;
      expect(article.datePublished).toBe('2026-12-11');
      expect(article.dateModified).toBe('2026-12-11');

      const guideFaq = seo.jsonLd.find(value => value['@type'] === 'FAQPage') as {
        mainEntity: { name: string; acceptedAnswer: { text: string } }[];
      };
      expect(guideFaq.mainEntity).toHaveLength(guide.faqs.length);
      guide.faqs.forEach((item, index) => {
        expect(guideFaq.mainEntity[index]?.name).toBe(item.question);
        expect(guideFaq.mainEntity[index]?.acceptedAnswer.text).toBe(item.answer);
      });
    }
  });

  it('keeps guide metadata unique, scannable, and strictly free of em dashes or banned terms', () => {
    expect(GUIDES.length).toBeGreaterThanOrEqual(5);
    expect(GUIDES.length).toBeLessThanOrEqual(6);
    expect(GUIDES_INDEX_META.title.length).toBeLessThanOrEqual(65);
    expect(GUIDES_INDEX_META.description.length).toBeGreaterThanOrEqual(120);
    expect(GUIDES_INDEX_META.description.length).toBeLessThanOrEqual(160);

    const titles = new Set<string>([GUIDES_INDEX_META.title]);
    const descriptions = new Set<string>([GUIDES_INDEX_META.description]);

    for (const guide of GUIDES) {
      expect(guide.title.length).toBeLessThanOrEqual(65);
      expect(guide.description.length).toBeGreaterThanOrEqual(120);
      expect(guide.description.length).toBeLessThanOrEqual(160);
      titles.add(guide.title);
      descriptions.add(guide.description);

      const copy = [
        guide.title,
        guide.description,
        guide.h1,
        guide.shortAnswer,
        ...guide.intro,
        ...(guide.table ? [guide.table.caption, ...guide.table.headers, ...guide.table.rows.flat()] : []),
        ...guide.sections.flatMap(section => [
          section.heading,
          section.directAnswer,
          ...section.paragraphs,
          ...(section.bullets?.flatMap(item => [item.label, item.text]) ?? []),
          ...(section.steps?.flatMap(item => [item.title, item.detail]) ?? []),
        ]),
        ...guide.faqs.flatMap(faq => [faq.question, faq.answer]),
      ].join(' ');

      expect(copy).not.toContain('\u2014');
      expect(copy).not.toMatch(BANNED_JARGON);
    }

    expect(titles.size).toBe(GUIDES.length + 1);
    expect(descriptions.size).toBe(GUIDES.length + 1);
  });

  it('includes /guides and all guide articles in sitemap.xml', () => {
    const sitemap = readFileSync('web/public/sitemap.xml', 'utf8');
    expect(sitemap).toContain('<loc>https://bonsai-x.vercel.app/guides</loc>');
    for (const guide of GUIDES) {
      expect(sitemap).toContain(`<loc>https://bonsai-x.vercel.app/guides/${guide.slug}</loc>`);
    }
  });

  it('formats llms.txt per llmstxt.org with H1, blockquote summary, guides, and Markdown links', () => {
    const llms = readFileSync('web/public/llms.txt', 'utf8');
    expect(llms).toMatch(/^# Bonsai\b/m);
    expect(llms).toMatch(/^> .+/m);
    expect(llms).toMatch(/^## .+/m);
    expect(llms).toContain('## Guides');
    expect(llms).not.toContain('\u2014');

    const markdownLinks = [...llms.matchAll(/\[[^\]]+\]\((https:\/\/[^)]+)\)/g)].map(match => match[1]);
    expect(markdownLinks).toEqual(expect.arrayContaining([
      'https://bonsai-x.vercel.app/',
      'https://bonsai-x.vercel.app/download',
      'https://bonsai-x.vercel.app/guides',
      ...GUIDES.map(guide => `https://bonsai-x.vercel.app/guides/${guide.slug}`),
      'https://bonsai-x.vercel.app/studio',
      'https://bonsai-x.vercel.app/privacy',
      'https://bonsai-x.vercel.app/terms',
      'https://bonsai-x.vercel.app/download-meta.json',
      'https://bonsai-x.vercel.app/sitemap.xml',
      'https://bonsai-x.vercel.app/llms-full.txt',
      'https://github.com/0xMashrafe/bonsai',
      'https://github.com/0xMashrafe/bonsai/releases',
    ]));

    // Ensure every URL in llms.txt is a proper Markdown link rather than bare text.
    const stripped = llms.replace(/\[[^\]]+\]\(https:\/\/[^)]+\)/g, '');
    expect(stripped).not.toMatch(/https?:\/\//);
  });

  it('generates llms-full.txt with H1, blockquote, install steps, guides, FAQs, and clean copy', () => {
    const generated = buildLlmsFull();
    const published = readFileSync('web/public/llms-full.txt', 'utf8');
    expect(published).toBe(generated);
    expect(published).toMatch(/^# Bonsai\b/m);
    expect(published).toMatch(/^> .+/m);
    expect(published).toContain('Version: 2.1.0');
    expect(published).toContain('## Guides');
    expect(published).not.toContain('\u2014');
    const prose = published.replace(/https?:\/\/[^\s)]+/g, '');
    expect(prose).not.toMatch(BANNED_JARGON);

    for (const step of INSTALL_STEPS) expect(published).toContain(step.title);
    for (const guide of GUIDES) expect(published).toContain(`https://bonsai-x.vercel.app/guides/${guide.slug}`);
    for (const faq of FAQS) {
      expect(published).toContain(faq.question);
      expect(published).toContain(faq.answer);
    }
  });

  it('allows search and AI retrieval crawlers in robots.txt', () => {
    const robots = readFileSync('web/public/robots.txt', 'utf8');
    for (const agent of ['Googlebot', 'Googlebot-Image', 'Bingbot', 'OAI-SearchBot', 'ChatGPT-User', 'PerplexityBot', 'Claude-SearchBot', 'ClaudeBot', '*']) {
      expect(robots).toContain(`User-agent: ${agent}`);
    }
    expect(robots).not.toMatch(/^Disallow:\s*\//m);
    expect(robots).toContain('Sitemap: https://bonsai-x.vercel.app/sitemap.xml');
  });
});
