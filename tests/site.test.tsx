import { readFileSync } from 'node:fs';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { Site, NotFound } from '../web/src/App';

beforeAll(() => {
  Element.prototype.scrollIntoView = vi.fn();
  Object.defineProperty(window, 'scrollTo', { writable: true, value: vi.fn() });
  Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', { writable: true, value: () => null });
  Object.defineProperty(document, 'fonts', { writable: true, value: { ready: Promise.resolve() } });
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query: string) => ({ matches: false, media: query, onchange: null, addListener: () => {}, removeListener: () => {}, addEventListener: () => {}, removeEventListener: () => {}, dispatchEvent: () => false }),
  });
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal('IntersectionObserver', class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal('requestAnimationFrame', () => 1);
  vi.stubGlobal('cancelAnimationFrame', () => undefined);
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
});

describe('Bonsai launch site', () => {
  it('renders the dark Bonsai design with real download and GitHub links', () => {
    render(<Site path="/" />);
    expect(screen.getByRole('heading', { level: 1, name: /clean up your/i })).toBeTruthy();
    const downloads = screen.getAllByRole('link', { name: /download for chrome/i });
    expect(downloads[0]?.getAttribute('href')).toBe('/download?source=hero');
    expect(screen.getByRole('link', { name: /star on github/i }).getAttribute('href')).toBe('https://github.com/0xMashrafe/bonsai');
    expect(screen.getByRole('link', { name: /try live studio/i }).getAttribute('href')).toBe('/studio');
    expect(screen.queryByText(/npx bonsai-x/i)).toBeNull();
    expect(document.querySelector('.hero-meta')).toBeNull();
    expect(document.querySelectorAll('#top a[href]').length).toBe(3);
    expect(document.querySelectorAll('[data-reveal]').length).toBeGreaterThan(3);
    expect(document.querySelectorAll('main')).toHaveLength(1);
  });

  it('uses the production domain for canonical and social preview URLs', () => {
    const html = readFileSync('web/index.html', 'utf8');
    expect(html).toContain('<link rel="canonical" href="https://bonsai-x.vercel.app/" />');
    expect(html).toContain('<meta property="og:url" content="https://bonsai-x.vercel.app/" />');
    expect(html).toContain('<meta property="og:image" content="https://bonsai-x.vercel.app/og-image.png" />');
    expect(html).toContain('<meta name="twitter:image" content="https://bonsai-x.vercel.app/og-image.png" />');
    expect(html).not.toContain('content="/og-image.png"');
  });

  it('uses the exact GitHub Octicon path and keeps every brand mark drawable', () => {
    render(<Site path="/" />);
    const path = screen.getByRole('link', { name: /star on github/i }).querySelector('svg path');
    expect(path?.getAttribute('d')).toMatch(/^M12 \.297c-6\.63/);
    for (const mark of document.querySelectorAll('svg')) {
      expect(mark.getAttribute('viewBox')).toBeTruthy();
    }
    const brands = [...document.querySelectorAll('svg[data-brand]')].map(mark => mark.getAttribute('data-brand'));
    expect(new Set(brands)).toEqual(new Set(['openai', 'claude', 'gemini', 'deepseek', 'grok']));
    for (const mark of document.querySelectorAll('svg[data-brand]')) {
      expect((mark.querySelector('path')?.getAttribute('d') ?? '').length).toBeGreaterThan(80);
      expect(mark.getAttribute('fill')).toBe('currentColor');
    }
    expect(document.querySelectorAll('image')).toHaveLength(0);
  });

  it('lets visitors use the recessed Keep, Cut and Lock controls', async () => {
    render(<Site path="/" />);
    const row = screen.getByTestId('row-NousResearch');
    const keep = within(row).getByRole('button', { name: 'Keep' });
    const cut = within(row).getByRole('button', { name: 'Cut' });
    const lock = within(row).getByRole('button', { name: 'Lock' });
    expect(keep.getAttribute('aria-pressed')).toBe('true');
    await userEvent.click(lock);
    expect(lock.getAttribute('aria-pressed')).toBe('true');
    expect(keep.getAttribute('aria-pressed')).toBe('false');
    await userEvent.click(cut);
    expect(cut.getAttribute('aria-pressed')).toBe('true');
    expect(screen.getAllByRole('button', { name: /Start trimming/i }).length).toBeGreaterThan(0);
  });

  it('opens on the headline and shows the three card safety deck', () => {
    render(<Site path="/" />);
    expect(screen.queryByText(/works in chrome/i)).toBeNull();
    expect(screen.queryByText(/100% free/i)).toBeNull();
    const safety = document.querySelector('#safety');
    expect(safety).toBeTruthy();
    const section = safety as HTMLElement;
    for (const pillar of ['human rhythm', 'practice mode first', 'auto-pause shield']) {
      expect(within(section).getByRole('heading', { name: pillar })).toBeTruthy();
    }
    for (const copy of [
      'random breaks, active daytime hours only, never more than about 40 a day.',
      'test the entire flow with zero real unfollows until you feel ready.',
      'stops for 24 hours if X shows any slowdown, plus a full undo list.',
    ]) {
      expect(within(section).getByText(copy)).toBeTruthy();
    }
    // the typographic spec grid from the interim design is gone
    for (const index of ['01', '02', '03']) expect(within(section).queryByText(index)).toBeNull();
    for (const figure of ['~40/day', '0 servers', '24h pause']) expect(within(section).queryByText(figure)).toBeNull();
    // the real X mark in the heading plus one icon per card
    expect(section.querySelectorAll('svg')).toHaveLength(4);
    expect(section.querySelectorAll('svg[aria-label="X"]')).toHaveLength(1);
  });

  it('gives the free wake a drag handle that never selects page text', () => {
    render(<Site path="/" />);
    const wake = screen.getByTestId('ascii-wake');
    expect(wake.tagName).toBe('CANVAS');
    expect(wake.getAttribute('draggable')).toBe('false');
    expect(wake.className).toContain('select-none');
    expect(wake.className).toContain('touch-none');
    expect(wake.className).toContain('cursor-grab');
    expect(wake.className).not.toContain('cursor-grabbing');
  });

  it('leaves the free wake without a drag handle under reduced motion', () => {
    const media = (matches: boolean) => (query: string) => ({ matches, media: query, onchange: null, addListener: () => {}, removeListener: () => {}, addEventListener: () => {}, removeEventListener: () => {}, dispatchEvent: () => false });
    Object.defineProperty(window, 'matchMedia', { writable: true, value: media(true) });
    try {
      render(<Site path="/" />);
      const wake = screen.getByTestId('ascii-wake');
      expect(wake.className).not.toContain('cursor-grab');
      expect(wake.className).toContain('select-none');
    } finally {
      Object.defineProperty(window, 'matchMedia', { writable: true, value: media(false) });
    }
  });

  it('renders four demo rows inside a desktop sized window', () => {
    render(<Site path="/" />);
    expect(document.querySelectorAll('[data-testid^="row-"]')).toHaveLength(4);
    const demo = screen.getByTestId('hero-demo');
    expect(demo.className).toContain('lg:max-w-6xl');
    expect(demo.querySelector('[data-testid="demo-dither"]')).toBeTruthy();
    for (const label of ['Safe', 'Gentle']) {
      expect(within(demo).getByRole('button', { name: new RegExp(`^${label} `) })).toBeTruthy();
    }
  });

  it('gives every account a capitalized Following pill and a filled queue card', () => {
    render(<Site path="/" />);
    const rows = [...document.querySelectorAll('[data-testid^="row-"]')];
    expect(rows).toHaveLength(4);
    for (const row of rows) {
      const pill = row.querySelector('[data-testid^="follow-"]');
      expect(pill?.textContent?.trim()).toBe('Following');
      const handle = row.querySelector('[data-testid^="follow-"]')?.closest('.x-ui')?.textContent ?? '';
      expect(handle).toContain('@');
    }
    const card = screen.getByTestId('queue-card');
    expect(within(card).getByText('Next to trim')).toBeTruthy();
    expect(within(card).getByText('@ai_thread_daily')).toBeTruthy();
    expect(within(card).getByText('AI: Cut · hype threads')).toBeTruthy();
    expect(within(card).getByText('random break · daytime hours only')).toBeTruthy();
    expect(within(card).getByText('Mutuals locked')).toBeTruthy();
    expect(within(card).getByText('1 protected')).toBeTruthy();
    expect(within(card).getByText('Undo history')).toBeTruthy();
    expect(within(card).getByText('every trim reversible')).toBeTruthy();
  });

  it('uses the obsidian pace switch and shows the license in the footer', async () => {
    render(<Site path="/" />);
    const gentle = screen.getByRole('button', { name: /Gentle/i });
    await userEvent.click(gentle);
    expect(gentle.getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByRole('link', { name: 'FSL-1.1-MIT' }).getAttribute('href')).toBe('https://github.com/0xMashrafe/bonsai/blob/main/LICENSE.md');
    expect(screen.getAllByText(/FSL-1.1-MIT/).length).toBeGreaterThan(0);
  });

  it('keeps a branded 404 instead of a dead end', () => {
    render(<NotFound />);
    expect(screen.getByRole('heading', { level: 1, name: /This branch does not lead anywhere/i })).toBeTruthy();
    expect(screen.getByRole('link', { name: /Return to Bonsai/i }).getAttribute('href')).toBe('/');
  });


  it('serves the download hub with install steps, safety rules, and real FAQs', async () => {
    render(<Site path="/download" />);
    expect(screen.getByRole('heading', { level: 1, name: /get Bonsai/i })).toBeTruthy();
    expect(screen.getByText('Unzip the download')).toBeTruthy();
    expect(screen.getAllByText(/capped at 20 an hour and 100 a day/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/Is Bonsai safe for my X account/i)).toBeTruthy();
    expect(screen.getByRole('link', { name: /GitHub Releases/i }).getAttribute('href')).toBe('https://github.com/0xMashrafe/bonsai/releases');
  });

  it('renders plain terms with legal footer links', () => {
    render(<Site path="/terms" />);
    expect(screen.getByRole('heading', { level: 1, name: 'Terms of Use' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'privacy' })).toBeTruthy();
  });

  it('renders the privacy policy with the local storage section', () => {
    render(<Site path="/privacy" />);
    expect(screen.getByRole('heading', { level: 1, name: 'Privacy Policy' })).toBeTruthy();
    expect(screen.getByText(/Cookies and local storage/i)).toBeTruthy();
    expect(screen.getByText(/no advertising cookies/i)).toBeTruthy();
  });
});
