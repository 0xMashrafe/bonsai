import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { getRouteSeo, headHtml } from '../web/src/seo';
import { FAQS } from '../web/src/download-content';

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
      'https://github.com/0xMashrafe/bonsai',
      'https://github.com/0xMashrafe/bonsai/releases',
    ]));

    // Ensure every URL in llms.txt is a proper Markdown link rather than bare text.
    const stripped = llms.replace(/\[[^\]]+\]\(https:\/\/[^)]+\)/g, '');
    expect(stripped).not.toMatch(/https?:\/\//);
  });
});
