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

test('landing exposes real permissions and the local ZIP fallback', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'A better feed is grown, not scrolled.' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Download for Chrome' }).first()).toHaveAttribute('href', '/downloads/bonsai-chrome.zip');
  await page.locator('#permissions').scrollIntoViewIfNeeded();
  await expect(page.getByText('Keep your data on this device')).toBeVisible();
  await expect(page.getByText('0 external servers')).toBeVisible();
  await expect(page.locator('.permission-row')).toHaveCount(4);
  await page.screenshot({ path: '.qa/landing-desktop.png', fullPage: true });
});

test('studio supports keyboard triage and completes a safe Dry Run', async ({ page }) => {
  await page.goto('/studio');
  await page.getByRole('tab', { name: /Curate/ }).click();
  await expect(page.getByText('Nous Research')).toBeVisible();
  await expect(page.locator('.account-card')).toHaveCount(8);
  await page.keyboard.press('j');
  await expect(page.locator('[data-handle="thsottiaux"]')).toHaveClass(/is-selected/);
  await page.keyboard.press('2');
  await expect(page.getByRole('button', { name: 'Cut @thsottiaux' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Zero Tweets', exact: true }).click();
  await expect(page.locator('.account-card')).toHaveCount(1);
  await expect(page.getByText('Zero', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'All', exact: true }).click();
  await page.getByRole('button', { name: /Queue 2 approved cuts/ }).click();
  await page.getByRole('button', { name: 'Start Dry Run', exact: true }).click();
  await expect(page.locator('.activity-item').first()).toContainText('Demo Dry Run passed');
  await page.getByRole('tab', { name: /History/ }).click();
  await expect(page.locator('.history-card')).toHaveCount(1);
  await expect(page.getByText('1 recorded actions')).toBeVisible();
  await page.screenshot({ path: '.qa/studio-history.png', fullPage: true });
});

test('Live Mode cannot bypass the first-run gate', async ({ page }) => {
  await page.goto('/studio');
  await page.getByRole('tab', { name: /Autopilot/ }).click();
  await page.getByRole('switch', { name: 'Live Mode' }).click();
  await expect(page.getByRole('dialog', { name: 'Enable Live Mode?' })).toBeVisible();
  await expect(page.getByText('Complete one Dry Run first.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'I understand, enable Live Mode' })).toBeDisabled();
});

test('mobile landing and narrow studio have no horizontal overflow', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.getByRole('button', { name: 'Open navigation' }).click();
  await expect(page.getByRole('navigation', { name: 'Main navigation' })).toBeVisible();
  await page.screenshot({ path: '.qa/landing-mobile.png', fullPage: true });
  await page.goto('/studio');
  await expect(page.getByText('Demo', { exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.getByRole('tab', { name: /Curate/ }).click();
  await expect(page.getByText('Nous Research')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.screenshot({ path: '.qa/studio-mobile.png', fullPage: true });
});

test('404 route carries the brand instead of a browser dead end', async ({ page }) => {
  await page.goto('/this-branch-was-pruned');
  await expect(page.getByRole('heading', { level: 1, name: 'This branch does not lead anywhere.' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Return to Bonsai' })).toHaveAttribute('href', '/');
});

test('header settings opens the provider drawer after navigation settles', async ({ page }) => {
  await page.goto('/studio');
  await page.getByRole('button', { name: 'AI provider settings' }).click();
  await expect(page.getByRole('dialog', { name: 'AI provider' })).toBeVisible();
  await expect(page.getByText('Direct browser-to-provider requests. Bonsai never proxies your key or profiles.')).toBeVisible();
});

test('landing and studio have no serious axe violations', async ({ page }) => {
  for (const route of ['/', '/studio']) {
    await page.goto(route);
    await expect(page.locator('.studio-shell')).toBeVisible();
    await page.addScriptTag({ path: axePath });
    const results = await page.evaluate(async () => {
      const axe = (window as unknown as { axe: { run: () => Promise<{ violations: { id: string; impact: string | null; description: string; nodes: unknown[] }[] }> } }).axe;
      return axe.run();
    });
    const serious = results.violations.filter(item => ['serious', 'critical'].includes(item.impact ?? ''));
    expect(serious.length, `${route}: ${JSON.stringify(serious.map(item => ({ id: item.id, nodes: item.nodes })))}`).toBe(0);
  }
});
