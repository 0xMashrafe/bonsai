import { describe, expect, it } from 'vitest';
import { renderRoute } from '../web/src/entry-server';

describe('static route rendering', () => {
  it('renders real body content for every indexable route', () => {
    expect(renderRoute('/').html).toContain('clean up your');
    expect(renderRoute('/download').html).toContain('install in three quiet steps');
    expect(renderRoute('/terms').html).toContain('Terms of Use');
    expect(renderRoute('/privacy').html).toContain('Cookies and local storage');
  });

  it('gives each route its own head and canonical', () => {
    expect(renderRoute('/download').head).toContain('<title>Download Bonsai v2.1.0 for Chrome</title>');
    expect(renderRoute('/terms').head).toContain('https://bonsai-x.vercel.app/terms');
    expect(renderRoute('/privacy').head).toContain('https://bonsai-x.vercel.app/privacy');
    expect(renderRoute('/').html).not.toContain('<!--$-->');
  });
});
