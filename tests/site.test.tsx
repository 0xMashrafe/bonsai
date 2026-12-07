import { readFileSync } from 'node:fs';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import LandingPage, { NotFound } from '../web/src/App';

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
});

describe('Bonsai launch site', () => {
  it('renders the dark Bonsai design with real download and GitHub links', () => {
    render(<LandingPage />);
    expect(screen.getByRole('heading', { level: 1, name: /clean up your/i })).toBeTruthy();
    const downloads = screen.getAllByRole('link', { name: /download for chrome/i });
    expect(downloads[0]?.getAttribute('href')).toBe('/downloads/bonsai-chrome.zip');
    expect(screen.getByRole('link', { name: /star on github/i }).getAttribute('href')).toBe('https://github.com/0xMashrafe/bonsai');
    expect(screen.getByRole('link', { name: /release notes on github/i }).getAttribute('href')).toBe('https://github.com/0xMashrafe/bonsai/releases');
    expect(screen.queryByText(/npx bonsai-x/i)).toBeNull();
    const meta = screen.getByText('no signup, no card').parentElement;
    expect(meta?.className).toContain('backdrop-blur-md');
    expect(meta?.className).toContain('bg-black/70');
    expect(document.querySelectorAll('[data-reveal]').length).toBeGreaterThan(3);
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
    render(<LandingPage />);
    const path = screen.getByRole('link', { name: /star on github/i }).querySelector('svg path');
    expect(path?.getAttribute('d')).toMatch(/^M12 \.297c-6\.63/);
    for (const mark of document.querySelectorAll('svg')) {
      expect(mark.getAttribute('viewBox')).toBeTruthy();
    }
  });

  it('lets visitors use the recessed Keep, Unfollow and Protect controls', async () => {
    render(<LandingPage />);
    const row = screen.getByTestId('row-NousResearch');
    const keep = within(row).getByRole('button', { name: 'Keep' });
    const protect = within(row).getByRole('button', { name: 'Protect' });
    expect(keep.getAttribute('aria-pressed')).toBe('true');
    await userEvent.click(protect);
    expect(protect.getAttribute('aria-pressed')).toBe('true');
    expect(keep.getAttribute('aria-pressed')).toBe('false');
    expect(screen.getAllByRole('button', { name: /Test Practice Run/i }).length).toBeGreaterThan(0);
  });

  it('uses the obsidian pace switch and shows the license in the footer', async () => {
    render(<LandingPage />);
    const gentle = screen.getByRole('button', { name: /Extra Gentle/i });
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
});
