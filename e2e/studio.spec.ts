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
  await expect(page.getByRole('link', { name: /download for chrome/i }).first()).toHaveAttribute('href', '/downloads/bonsai-chrome.zip');
  await expect(page.getByRole('link', { name: /star on github/i })).toHaveAttribute('href', 'https://github.com/0xMashrafe/bonsai');
  await expect(page.getByRole('link', { name: /release notes on github/i })).toHaveAttribute('href', 'https://github.com/0xMashrafe/bonsai/releases');
  await expect(page.getByRole('link', { name: 'FSL-1.1-MIT' })).toHaveAttribute('href', 'https://github.com/0xMashrafe/bonsai/blob/main/LICENSE.md');
  const body = await page.locator('body').innerText();
  expect(body).not.toContain('npx bonsai-x');
  await page.screenshot({ path: '.qa/landing-desktop.png', fullPage: true });
});

test('hero demo uses recessed decisions and the obsidian pace switch', async ({ page }) => {
  await page.goto('/');
  const row = page.getByTestId('row-ai_thread_daily');
  const unfollow = row.getByRole('button', { name: 'Unfollow' });
  const protect = row.getByRole('button', { name: 'Protect' });
  await expect(unfollow).toHaveAttribute('aria-pressed', 'true');
  await expect(protect).toHaveAttribute('aria-pressed', 'false');
  await protect.click();
  await expect(protect).toHaveAttribute('aria-pressed', 'true');
  await expect(unfollow).toHaveAttribute('aria-pressed', 'false');
  await unfollow.click();
  await expect(unfollow).toHaveAttribute('aria-pressed', 'true');
  const gentle = page.getByRole('button', { name: /Extra Gentle/ });
  await gentle.click();
  await expect(gentle).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: /Test Practice Run/i }).click();
  await expect(row).toContainText('practice unfollowed', { timeout: 10_000 });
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
    if (width === 390) {
      await page.screenshot({ path: '.qa/studio-mobile.png', fullPage: true });
      await page.goto('/');
      await page.screenshot({ path: '.qa/landing-mobile.png', fullPage: true });
    }
  }
});

test('landing and studio have no serious axe violations', async ({ page }) => {
  for (const route of ['/', '/studio']) {
    await page.goto(route);
    await page.waitForLoadState('networkidle');
    await page.addScriptTag({ path: axePath });
    const results = await page.evaluate(async () => {
      const axe = (window as unknown as { axe: { run: () => Promise<{ violations: { id: string; impact: string | null; description: string; nodes: unknown[] }[] }> } }).axe;
      return axe.run();
    });
    const serious = results.violations.filter(item => ['serious', 'critical'].includes(item.impact ?? ''));
    expect(serious.length, `${route}: ${JSON.stringify(serious.map(item => ({ id: item.id, nodes: item.nodes })))}`).toBe(0);
  }
});

test('404 route carries the brand instead of a browser dead end', async ({ page }) => {
  await page.goto('/this-branch-was-pruned');
  await expect(page.getByRole('heading', { level: 1, name: 'This branch does not lead anywhere.' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Return to Bonsai' })).toHaveAttribute('href', '/');
});
