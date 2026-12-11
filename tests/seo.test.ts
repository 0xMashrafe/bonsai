import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { buildLlmsFull, getRouteSeo, headHtml } from '../web/src/seo';
import { FAQS, INSTALL_STEPS } from '../web/src/download-content';

describe('SEO and discovery metadata', () => {
  it('uses exact production canonicals and social images', () => {
    expect(getRouteSeo('/').canonical).toBe('https://bonsai-x.vercel.app/');
    expect(getRouteSeo('/download').canonical).toBe('https://bonsai-x.vercel.app/download');
    expect(getRouteSeo('/privacy').image).toBe('https://bonsai-x.vercel.app/og-image.png');
    expect(headHtml('/download')).toContain('application/ld+json');
  });

  it('emits SoftwareApplication, WebSite, FAQPage, and HowTo where needed', () => {
    const home = getRouteSeo('/').jsonLd.map(value => value['@type']);
    const download = getRouteSeo('/download').jsonLd.map(value => value['@type']);
    expect(home).toEqual(expect.arrayContaining(['SoftwareApplication', 'WebSite']));
    expect(download).toEqual(expect.arrayContaining(['SoftwareApplication', 'FAQPage', 'HowTo']));
    const faq = getRouteSeo('/download').jsonLd.find(value => value['@type'] === 'FAQPage') as { mainEntity: unknown[] };
    expect(faq.mainEntity).toHaveLength(FAQS.length);
    expect(FAQS.length).toBeGreaterThanOrEqual(8);
  });

  it('formats llms.txt per llmstxt.org with H1, blockquote summary, and Markdown links', () => {
    const llms = readFileSync('web/public/llms.txt', 'utf8');
    expect(llms).toMatch(/^# Bonsai\b/m);
    expect(llms).toMatch(/^> .+/m);
    expect(llms).toMatch(/^## .+/m);
    expect(llms).not.toContain('\u2014');

    const markdownLinks = [...llms.matchAll(/\[[^\]]+\]\((https:\/\/[^)]+)\)/g)].map(match => match[1]);
    expect(markdownLinks).toEqual(expect.arrayContaining([
      'https://bonsai-x.vercel.app/',
      'https://bonsai-x.vercel.app/download',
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

  it('generates llms-full.txt with H1, blockquote, install steps, FAQs, and clean copy', () => {
    const generated = buildLlmsFull();
    const published = readFileSync('web/public/llms-full.txt', 'utf8');
    expect(published).toBe(generated);
    expect(published).toMatch(/^# Bonsai\b/m);
    expect(published).toMatch(/^> .+/m);
    expect(published).toContain('Version: 2.1.0');
    expect(published).not.toContain('\u2014');
    const prose = published.replace(/https?:\/\/[^\s)]+/g, '');
    expect(prose).not.toMatch(/\b(graphql|manifest|json|dom|byok|dry-run|circuit breaker)\b/i);

    for (const step of INSTALL_STEPS) expect(published).toContain(step.title);
    for (const faq of FAQS) {
      expect(published).toContain(faq.question);
      expect(published).toContain(faq.answer);
    }
  });

  it('allows search and AI retrieval crawlers in robots.txt', () => {
    const robots = readFileSync('web/public/robots.txt', 'utf8');
    for (const agent of ['Googlebot', 'Bingbot', 'OAI-SearchBot', 'ChatGPT-User', 'PerplexityBot', 'Claude-SearchBot', 'ClaudeBot', '*']) {
      expect(robots).toContain(`User-agent: ${agent}`);
    }
    expect(robots).not.toMatch(/^Disallow:\s*\//m);
    expect(robots).toContain('Sitemap: https://bonsai-x.vercel.app/sitemap.xml');
  });
});
