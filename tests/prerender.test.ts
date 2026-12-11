import { describe, expect, it } from 'vitest';
import { renderRoute } from '../web/src/entry-server';
import { GUIDES, GUIDES_INDEX_META } from '../web/src/guides-content';

describe('static route rendering', () => {
  it('renders real body content for every indexable route', () => {
    expect(renderRoute('/').html).toContain('clean up your');
    expect(renderRoute('/download').html).toContain('install in three quiet steps');
    expect(renderRoute('/terms').html).toContain('Terms of Use');
    expect(renderRoute('/privacy').html).toContain('Cookies and local storage');

    const guidesIndex = renderRoute('/guides');
    expect(guidesIndex.html).toContain('data-page="guides"');
    expect(guidesIndex.html).toContain(GUIDES_INDEX_META.h1);

    for (const guide of GUIDES) {
      const rendered = renderRoute(`/guides/${guide.slug}`);
      expect(rendered.html).toContain(`data-page="guide-${guide.slug}"`);
      expect(rendered.html).toContain('Short Answer');
      expect(rendered.html).toContain(guide.h1);
    }
  });

  it('gives each route its own head and canonical', () => {
    expect(renderRoute('/').head).toContain('<title>Unfollow Inactive X (Twitter) Accounts Safely · Bonsai</title>');
    expect(renderRoute('/download').head).toContain('<title>Download Bonsai · Free X (Twitter) Unfollow Extension</title>');
    expect(renderRoute('/terms').head).toContain('https://bonsai-x.vercel.app/terms');
    expect(renderRoute('/privacy').head).toContain('https://bonsai-x.vercel.app/privacy');
    expect(renderRoute('/guides').head).toContain('https://bonsai-x.vercel.app/guides');
    expect(renderRoute('/guides').head).toContain('CollectionPage');
    for (const guide of GUIDES) {
      const { head } = renderRoute(`/guides/${guide.slug}`);
      expect(head).toContain(`https://bonsai-x.vercel.app/guides/${guide.slug}`);
      expect(head).toContain('"@type":"Article"');
      expect(head).toContain('"@type":"BreadcrumbList"');
      expect(head).toContain('"@type":"FAQPage"');
    }
    expect(renderRoute('/').html).not.toContain('<!--$-->');
  });
});
