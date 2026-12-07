import { createRequire } from 'node:module';
import { expect, test } from '@playwright/test';

const require = createRequire(import.meta.url);
const axePath = require.resolve('axe-core/axe.min.js');

test.beforeEach(async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('close', () => expect(errors).toEqual([]));
});

test('landing uses the new design with a real local download and real GitHub links', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: /clean up your/i })).toBeVisible();
  await expect(page.getByRole('link', { name: /download for chrome/i }).first()).toHaveAttribute('href', '/download?source=hero');
  await expect(page.getByRole('link', { name: /star on github/i })).toHaveAttribute('href', 'https://github.com/0xMashrafe/bonsai');
  await expect(page.locator('.hero-meta')).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'FSL-1.1-MIT' })).toHaveAttribute('href', 'https://github.com/0xMashrafe/bonsai/blob/main/LICENSE.md');
  const body = await page.locator('body').innerText();
  expect(body).not.toContain('npx bonsai-x');
  await page.screenshot({ path: '.qa/landing-desktop.png', fullPage: true });
});

test('hero demo keeps three compact rows and recessed Keep, Cut and Lock decisions', async ({ page }) => {
  await page.goto('/');
  const rows = page.locator('[data-testid^="row-"]');
  await expect(rows).toHaveCount(3);
  const row = page.getByTestId('row-ai_thread_daily');
  const cut = row.getByRole('button', { name: 'Cut' });
  const lock = row.getByRole('button', { name: 'Lock' });
  const keep = row.getByRole('button', { name: 'Keep' });
  await expect(cut).toHaveAttribute('aria-pressed', 'true');
  await expect(lock).toHaveAttribute('aria-pressed', 'false');
  await lock.click();
  await expect(lock).toHaveAttribute('aria-pressed', 'true');
  await expect(cut).toHaveAttribute('aria-pressed', 'false');
  await cut.click();
  await expect(cut).toHaveAttribute('aria-pressed', 'true');
  await expect(keep).toHaveAttribute('aria-pressed', 'false');
  const gentle = page.getByRole('button', { name: /Extra Gentle/ });
  await gentle.click();
  await expect(gentle).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: /Start trimming/i }).click();
  await expect(row).toContainText('practice unfollowed', { timeout: 10_000 });

  const frame = page.locator('[aria-label="Bonsai panel"]').locator('xpath=..');
  const height = await frame.evaluate(element => element.getBoundingClientRect().height);
  expect(height, 'hero demo should stay short and scannable').toBeLessThan(520);
});

test('every brand mark draws with real geometry from a local inline path', async ({ page }) => {
  await page.goto('/');
  const marks = [
    page.getByRole('link', { name: /star on github/i }).locator('svg'),
    page.locator('svg[aria-label="X"]').first(),
    page.locator('svg[aria-label="verified"]').first(),
  ];
  for (const mark of marks) {
    const box = await mark.evaluate(element => {
      const svg = element as SVGSVGElement;
      const bounds = svg.getBBox();
      return { width: bounds.width, height: bounds.height };
    });
    expect(box.width).toBeGreaterThan(0);
    expect(box.height).toBeGreaterThan(0);
  }
  const brands = page.locator('svg[data-brand]');
  const names = await brands.evaluateAll(nodes => [...new Set(nodes.map(node => node.getAttribute('data-brand')))]);
  expect(names.sort()).toEqual(['claude', 'deepseek', 'gemini', 'grok', 'openai']);
  const boxes = await brands.evaluateAll(nodes => nodes.map(node => {
    const bounds = (node as SVGSVGElement).getBBox();
    return { width: bounds.width, height: bounds.height, d: node.querySelector('path')?.getAttribute('d')?.length ?? 0 };
  }));
  for (const box of boxes) {
    expect(box.width).toBeGreaterThan(0);
    expect(box.height).toBeGreaterThan(0);
    expect(box.d).toBeGreaterThan(80);
  }
  const githubPath = await page.getByRole('link', { name: /star on github/i }).locator('svg path').first().getAttribute('d');
  expect(githubPath).toMatch(/^M12 \.297c-6\.63/);
});

test('lenis handles anchors, reveals use transform and opacity, and reduced motion opts out', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveClass(/lenis-active/);
  await page.getByRole('link', { name: 'how it works' }).first().click();
  await expect(page).toHaveURL(/#how$/);
  await expect(page.locator('#how')).toBeInViewport();
  const transition = await page.locator('[data-reveal]').first().evaluate(element => getComputedStyle(element).transitionProperty);
  expect(transition).toContain('opacity');
  expect(transition).toContain('transform');
  expect(transition).not.toContain('height');

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('html')).not.toHaveClass(/lenis-active/);
  await expect(page.locator('[data-reveal]').first()).toHaveCSS('opacity', '1');
});

test('the landing makes no third-party runtime requests', async ({ page }) => {
  const external: string[] = [];
  page.on('request', request => {
    const url = new URL(request.url());
    if (!['127.0.0.1', 'localhost'].includes(url.hostname)) external.push(request.url());
  });
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  expect(external).toEqual([]);
});

test('studio opens in the same tab from the site and has a back link', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'studio', exact: true }).click();
  await expect(page).toHaveURL(/\/studio$/);
  await expect(page.getByRole('link', { name: /back to bonsai/i })).toHaveAttribute('href', '/');
  await expect(page.getByRole('tab', { name: /Review/ })).toBeVisible();
});

test('download, terms, and privacy pages render their real static content', async ({ page }) => {
  await page.goto('/download');
  await expect(page.getByRole('heading', { level: 1, name: /get Bonsai/i })).toBeVisible();
  await expect(page.getByText('install in three quiet steps')).toBeVisible();
  await expect(page.getByText(/questions people actually ask/i)).toBeVisible();
  const download = page.getByRole('link', { name: /Download Bonsai v2.1.0/i });
  await expect(download).toHaveAttribute('href', '/downloads/bonsai-chrome.zip');
  await page.goto('/terms');
  await expect(page.getByRole('heading', { level: 1, name: 'Terms of Use' })).toBeVisible();
  await page.goto('/privacy');
  await expect(page.getByRole('heading', { level: 1, name: 'Privacy Policy' })).toBeVisible();
  await expect(page.getByRole('heading', { name: /Cookies and local storage/i })).toBeVisible();
});

test('studio gates the first real trim and supports Keep, Cut and Settings', async ({ page }) => {
  await page.goto('/studio');
  await expect(page.getByRole('tab', { name: /Review/ })).toBeVisible();
  await page.getByRole('button', { name: 'Keep @nousresearch' }).click();
  await page.getByRole('button', { name: 'Cut @thsottiaux' }).click();
  await expect(page.getByRole('tab', { name: /Queue/ })).toContainText('2');
  await page.getByRole('button', { name: /Start trimming/i }).click();
  const dialog = page.getByRole('dialog', { name: /Trimming starts slowly/i });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText('Human pace')).toBeVisible();
  await expect(dialog.getByText('Built in safety pause')).toBeVisible();
  await expect(dialog.getByText('Always reversible')).toBeVisible();
  await dialog.getByRole('button', { name: /Got it, start trimming/i }).click();
  await expect(page.getByText(/Trimming @/i)).toBeVisible();
  await page.screenshot({ path: '.qa/studio-desktop.png', fullPage: true });
});

test('practice mode skips the real-trim sheet in Settings', async ({ page }) => {
  await page.goto('/studio');
  await expect(page.getByRole('tab', { name: /Review/ })).toBeVisible();
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('switch', { name: 'Practice mode' }).click();
  await page.getByRole('button', { name: 'Close' }).click();
  await page.getByRole('button', { name: /Start trimming/i }).click();
  await expect(page.getByRole('dialog', { name: /Trimming starts slowly/i })).toHaveCount(0);
  await expect(page.getByText(/Trimming @/i)).toBeVisible();
});

test('desktop and 360px to 420px mobile have no horizontal overflow', async ({ page }) => {
  await page.goto('/');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  for (const width of [360, 390, 420]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `landing at ${width}px`).toBe(true);
    await page.goto('/studio');
    await expect(page.getByRole('tab', { name: /Review/ })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `studio at ${width}px`).toBe(true);
    for (const route of ['/download', '/terms', '/privacy']) {
      await page.goto(route);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `${route} at ${width}px`).toBe(true);
    }
    if (width === 360) {
      await page.goto('/studio');
      await page.getByRole('tab', { name: /Done/ }).click();
      const strip = page.locator('.cleaning-days');
      await expect(strip.locator('.cleaning-day')).toHaveCount(14);
      expect(await strip.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    }
    if (width === 390) {
      await page.screenshot({ path: '.qa/studio-mobile.png', fullPage: true });
      await page.goto('/');
      await page.screenshot({ path: '.qa/landing-mobile.png', fullPage: true });
    }
  }
});

test('landing and studio have no serious axe violations on desktop or mobile', async ({ page }) => {
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
    for (const route of ['/', '/download', '/studio', '/terms', '/privacy']) {
      await page.goto(route);
      await page.waitForLoadState('networkidle');
      await page.addScriptTag({ path: axePath });
      const results = await page.evaluate(async () => {
        const axe = (window as unknown as { axe: { run: () => Promise<{ violations: { id: string; impact: string | null; description: string; nodes: unknown[] }[] }> } }).axe;
        return axe.run();
      });
      const serious = results.violations.filter(item => ['serious', 'critical'].includes(item.impact ?? ''));
      expect(serious.length, `${route} at ${width}: ${JSON.stringify(serious.map(item => ({ id: item.id, nodes: item.nodes })))}`).toBe(0);
    }
  }
});

test('404 route carries the brand instead of a browser dead end', async ({ page }) => {
  await page.goto('/this-branch-was-pruned');
  await expect(page.getByRole('heading', { level: 1, name: 'This branch does not lead anywhere.' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Return to Bonsai' })).toHaveAttribute('href', '/');
});
