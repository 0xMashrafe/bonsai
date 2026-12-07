import { describe, expect, it } from 'vitest';
import { getRouteSeo, headHtml } from '../web/src/seo';
import { FAQS } from '../web/src/site-content';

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
});
