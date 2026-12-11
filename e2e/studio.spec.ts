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

test('hero demo reads as a desktop browser window with recessed decisions', async ({ page }) => {
  await page.goto('/');
  const rows = page.locator('[data-testid^="row-"]');
  await expect(rows).toHaveCount(4);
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
  const gentle = page.getByRole('button', { name: /^Gentle/ });
  await gentle.click();
  await expect(gentle).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: /Start trimming/i }).click();
  await expect(row).toContainText('practice unfollowed', { timeout: 10_000 });
});

for (const width of [1024, 1280, 1440]) {
  test(`desktop hero keeps an air gap, unclipped demo controls and laptop proportions at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await expect(page.getByTestId('row-close_fren')).toBeVisible();

    const geometry = await page.evaluate(() => {
      const ctas = document.querySelector('[data-testid="hero-ctas"]')!.getBoundingClientRect();
      const dither = document.querySelector('[data-testid="demo-dither"]')!.getBoundingClientRect();
      const frame = document.querySelector('[data-testid="hero-demo"] > div:last-child')!.getBoundingClientRect();
      const how = document.querySelector('#how > div')!.getBoundingClientRect();
      return {
        ctaBottom: ctas.bottom,
        ditherTop: dither.top,
        frameWidth: frame.width,
        frameHeight: frame.height,
        leftDelta: Math.abs(frame.left - how.left),
        rightDelta: Math.abs(frame.right - how.right),
      };
    });
    expect(geometry.ditherTop - geometry.ctaBottom, 'dither must sit at least 40px under the CTAs').toBeGreaterThanOrEqual(40);
    expect(geometry.leftDelta, 'the demo must start flush with the How it works grid').toBeLessThanOrEqual(2);
    expect(geometry.rightDelta, 'the demo must end flush with the How it works grid').toBeLessThanOrEqual(2);
    expect(geometry.frameWidth, 'demo should read as a desktop window').toBeGreaterThanOrEqual(960);
    expect(geometry.frameHeight, 'demo height should feel like a laptop screen').toBeGreaterThanOrEqual(560);
    expect(geometry.frameHeight).toBeLessThanOrEqual(680);

    const clipped = await page.evaluate(() => {
      const panel = document.querySelector('[aria-label="Bonsai panel"]')!;
      const targets = [...panel.querySelectorAll('button')];
      return targets
        .filter(button => button.scrollWidth > button.clientWidth + 1)
        .map(button => button.textContent?.trim() ?? '');
    });
    expect(clipped, 'side panel buttons must not clip their labels').toEqual([]);

    const paceLabels = await page.locator('.demo-pace-btn').allInnerTexts();
    expect(paceLabels.map(label => label.trim())).toEqual(['Safe · 40/day', 'Gentle · 25/day']);
    const paceClipped = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.demo-pace-btn')].filter(button => button.scrollWidth > button.clientWidth + 1).length);
    expect(paceClipped, 'pace toggle labels must not clip').toBe(0);

    const followPills = await page.evaluate(() => [...document.querySelectorAll('[data-testid^="follow-"]')].map(pill => {
      const label = pill.querySelector('span')!;
      const body = pill.getBoundingClientRect();
      const text = label.getBoundingClientRect();
      return {
        text: label.textContent?.trim() ?? '',
        clip: label.scrollWidth - label.clientWidth,
        drift: Math.abs((text.top + text.height / 2) - (body.top + body.height / 2)),
      };
    }));
    expect(followPills).toHaveLength(4);
    for (const pill of followPills) {
      expect(pill.text, 'the follow button reads Following, capitalized').toBe('Following');
      expect(pill.clip, `Following label must not clip at ${width}px`).toBeLessThanOrEqual(0);
      expect(pill.drift, `Following label must sit centered at ${width}px`).toBeLessThanOrEqual(1.5);
    }

    const panel = await page.evaluate(() => {
      const card = document.querySelector('[data-testid="queue-card"]')!.getBoundingClientRect();
      const dock = document.querySelector('[data-testid="panel-dock"]')!.getBoundingClientRect();
      const list = document.querySelector('[data-testid="demo-list"]')!;
      return { cardToDock: dock.top - card.bottom, listOverflow: list.scrollHeight - list.clientHeight };
    });
    expect(panel.cardToDock, 'the queue card must fill the panel instead of leaving a void').toBeLessThanOrEqual(24);
    expect(panel.listOverflow, 'the account rows must not be clipped').toBeLessThanOrEqual(0);
  });
}

test('safety deck keeps three cards over the dither with no contrast faults', async ({ page }) => {
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
    await page.goto('/');
    const geometry = await page.evaluate(() => {
      const section = document.querySelector('#safety')!;
      const cards = [...section.querySelectorAll('h3')].map(heading => heading.textContent?.trim());
      const card = section.firstElementChild!;
      return {
        cards,
        cardCount: cards.length,
        cardBackground: getComputedStyle(card).backgroundColor,
        ditherLayers: section.querySelectorAll('canvas').length,
      };
    });
    expect(geometry.cardCount).toBe(3);
    expect(geometry.cards).toEqual(['human rhythm', 'practice mode first', 'auto-pause shield']);
    expect(geometry.cardBackground).not.toBe('rgba(0, 0, 0, 0)');
    expect(geometry.ditherLayers).toBeGreaterThanOrEqual(1);

    await page.addScriptTag({ path: axePath });
    const contrast = await page.evaluate(async () => {
      const axe = (window as unknown as { axe: { run: (context: Element, options: unknown) => Promise<{ violations: { id: string; impact: string | null; nodes: unknown[] }[] }> } }).axe;
      const section = document.querySelector('#safety')!;
      const results = await axe.run(section, { runOnly: ['color-contrast'] });
      return results.violations.map(violation => ({ id: violation.id, impact: violation.impact, nodes: violation.nodes.length }));
    });
    expect(contrast, `safety contrast at ${width}px`).toEqual([]);
  }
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

test('lenis loads only on wheel, handles anchors, reveals use transform and opacity, and reduced motion opts out', async ({ page }) => {
  const lenisRequests: string[] = [];
  page.on('request', request => {
    const pathname = new URL(request.url()).pathname;
    if (pathname.includes('lenis')) lenisRequests.push(pathname);
  });
  await page.goto('/', { waitUntil: 'load' });
  await page.waitForTimeout(3000);
  expect(lenisRequests).toEqual([]);
  await expect(page.locator('html')).not.toHaveClass(/lenis-active/);

  await page.mouse.wheel(0, 120);
  await expect(page.locator('html')).toHaveClass(/lenis-active/);
  expect(lenisRequests.length).toBeGreaterThanOrEqual(1);

  await page.getByRole('link', { name: 'how it works' }).first().click();
  await expect(page).toHaveURL(/#how$/);
  await expect(page.locator('#how')).toBeInViewport();
  const transition = await page.locator('[data-reveal]').first().evaluate(element => getComputedStyle(element).transitionProperty);
  expect(transition).toContain('opacity');
  expect(transition).toContain('transform');
  expect(transition).not.toContain('height');

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/', { waitUntil: 'load' });
  await page.mouse.wheel(0, 120);
  await page.waitForTimeout(300);
  await expect(page.locator('html')).not.toHaveClass(/lenis-active/);
  await expect(page.locator('[data-reveal]').first()).toHaveCSS('opacity', '1');
});

test('desktop click and drag pulls the free wake without hijacking page text', async ({ page }) => {
  for (const width of [1440, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    const wake = page.getByTestId('ascii-wake');
    await wake.scrollIntoViewIfNeeded();
    await expect(wake).toBeVisible();
    // let lenis settle so the box we read is the box we press
    await page.waitForTimeout(900);

    await expect(wake, 'the wake rests with a grab handle').toHaveClass(/cursor-grab/);
    await expect(wake).not.toHaveClass(/cursor-grabbing/);

    const box = (await wake.boundingBox())!;
    const scrollBefore = await page.evaluate(() => window.scrollY);
    const layoutWidthBefore = await page.evaluate(() => document.documentElement.scrollWidth);
    const cx = box.x + box.width / 2;
    const cy = box.y + box.height / 2;

    await page.mouse.move(cx, cy);
    await page.mouse.down();
    await expect(wake, 'pressing must switch the wake into its drag state').toHaveClass(/cursor-grabbing/);

    // pull far past the canvas edges: pointer capture has to keep the drag alive
    for (let step = 1; step <= 12; step += 1) await page.mouse.move(cx + step * 22, cy + step * 5);
    await expect(wake, 'the drag must survive leaving the canvas').toHaveClass(/cursor-grabbing/);

    await page.mouse.up();
    await expect(wake, 'releasing must drop the pull so the wake springs back').toHaveClass(/cursor-grab/);
    await expect(wake).not.toHaveClass(/cursor-grabbing/);

    expect(await page.evaluate(() => window.getSelection()?.toString() ?? ''), `drag at ${width}px must not select page text`).toBe('');
    expect(await page.evaluate(() => window.scrollY), `drag at ${width}px must not scroll the page`).toBe(scrollBefore);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), `drag at ${width}px must not shift the layout`).toBe(layoutWidthBefore);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `drag at ${width}px must not overflow`).toBe(true);
  }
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

test('the hero demo halo shows emerald dither on all four sides and no boxy corners', async ({ page }) => {
  for (const width of [1440, 1920]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('/');
    await page.getByTestId('row-close_fren').scrollIntoViewIfNeeded();
    await page.waitForTimeout(1400);

    const halo = await page.evaluate(() => {
      const canvas = document.querySelector('[data-testid="demo-dither"] canvas') as HTMLCanvasElement;
      const frame = document.querySelector('[data-testid="hero-demo"] > div:last-child')!.getBoundingClientRect();
      const box = canvas.getBoundingClientRect();
      const scale = canvas.width / box.width;
      const emerald = (vx: number, vy: number, vw: number, vh: number) => {
        const probe = document.createElement('canvas');
        probe.width = Math.max(1, Math.round(vw * scale));
        probe.height = Math.max(1, Math.round(vh * scale));
        const ctx = probe.getContext('2d')!;
        ctx.drawImage(canvas, Math.round((vx - box.left) * scale), Math.round((vy - box.top) * scale), probe.width, probe.height, 0, 0, probe.width, probe.height);
        const data = ctx.getImageData(0, 0, probe.width, probe.height).data;
        let count = 0;
        for (let i = 0; i < data.length; i += 4) {
          if (data[i + 3]! > 20 && data[i + 1]! > data[i]! + 20 && data[i + 1]! > 40) count += 1;
        }
        return count;
      };
      const strip = 26;
      const corner = 100;
      const density = (vx: number, vy: number, size: number) => emerald(vx, vy, size, size) / (size * size);
      const sides = {
        top: emerald(frame.left, frame.top - strip, frame.width, strip - 2),
        bottom: emerald(frame.left, frame.bottom + 2, frame.width, strip - 2),
        left: emerald(frame.left - strip, frame.top, strip - 2, frame.height),
        right: emerald(frame.right + 2, frame.top, strip - 2, frame.height),
      };
      const sideDensity = {
        top: emerald(frame.left, frame.top - strip, frame.width, strip - 2) / (frame.width * (strip - 2)),
        left: emerald(frame.left - strip, frame.top, strip - 2, frame.height) / ((strip - 2) * frame.height),
      };
      return {
        sides,
        sideDensity,
        corners: {
          tl: density(box.left, box.top, corner),
          tr: density(box.right - corner, box.top, corner),
          bl: density(box.left, box.bottom - corner, corner),
          br: density(box.right - corner, box.bottom - corner, corner),
        },
      };
    });

    for (const side of ['top', 'bottom', 'left', 'right'] as const) {
      expect(halo.sides[side], `${side} dither at ${width}px`).toBeGreaterThan(200);
    }
    const densest = Math.max(halo.sideDensity.top, halo.sideDensity.left);
    for (const corner of ['tl', 'tr', 'bl', 'br'] as const) {
      expect(halo.corners[corner] * 4, `${corner} corner must stay dark at ${width}px`).toBeLessThan(densest);
    }
  }
});

test('desktop and 360px to 420px mobile have no horizontal overflow', async ({ page }) => {
  await page.goto('/');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  for (const width of [360, 390, 420, 768, 1024, 1280, 1440, 1920]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `landing at ${width}px`).toBe(true);
  }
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

test('inlines critical CSS, preloads fonts, defers offscreen canvases and skips Lenis on coarse mobile', async ({ page, browser }) => {
  const jsAtLoad: string[] = [];
  let loaded = false;
  page.on('request', request => {
    if (!loaded && request.resourceType() === 'script') jsAtLoad.push(new URL(request.url()).pathname);
  });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/', { waitUntil: 'load' });
  loaded = true;

  expect(jsAtLoad.every(path => /\/assets\/index-/.test(path))).toBe(true);
  expect(jsAtLoad.some(path => /DownloadPage|TermsPage|PrivacyPage|NotFoundPage|App-|lenis/.test(path))).toBe(false);

  const head = await page.evaluate(() => ({
    stylesheets: document.head.querySelectorAll('link[rel="stylesheet"]').length,
    preloads: [...document.head.querySelectorAll<HTMLLinkElement>('link[rel="preload"][as="font"]')].map(link => ({
      href: link.getAttribute('href') ?? '',
      type: link.getAttribute('type') ?? '',
      crossOrigin: link.getAttribute('crossorigin'),
    })),
    inlineStyle: document.head.querySelector('style')?.textContent ?? '',
    safetyCanvasWidth: (document.querySelector('#safety canvas') as HTMLCanvasElement | null)?.width ?? 0,
    wakeCanvasWidth: (document.querySelector('[data-testid="ascii-wake"]') as HTMLCanvasElement | null)?.width ?? 0,
    footerCanvasWidth: (document.querySelector('footer canvas') as HTMLCanvasElement | null)?.width ?? 0,
    demoDotWidth: (document.querySelector('[data-testid="demo-dither"] canvas') as HTMLCanvasElement | null)?.width ?? 0,
    demoBoxWidth: document.querySelector('[data-testid="demo-dither"]')?.getBoundingClientRect().width ?? 0,
  }));

  expect(head.stylesheets).toBe(0);
  expect(head.preloads).toHaveLength(2);
  expect(head.preloads.some(item => /inter-tight-latin-wght-normal-.*\.woff2$/.test(item.href))).toBe(true);
  expect(head.preloads.some(item => /jetbrains-mono-latin-wght-normal-.*\.woff2$/.test(item.href))).toBe(true);
  for (const preload of head.preloads) {
    expect(preload.type).toBe('font/woff2');
    expect(preload.crossOrigin).not.toBeNull();
  }
  expect(head.inlineStyle).toContain('@font-face');
  expect(head.inlineStyle).not.toContain('url(./');
  // Off-screen canvases must remain untouched until near viewport, and hero dots render at logical cell resolution.
  expect(head.safetyCanvasWidth).toBe(300);
  expect(head.wakeCanvasWidth).toBe(300);
  expect(head.footerCanvasWidth).toBe(300);
  expect(head.demoDotWidth).toBeLessThanOrEqual(Math.ceil(head.demoBoxWidth / 4) + 1);

  await page.locator('footer canvas').scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  const footerCanvas = await page.evaluate(() => {
    const canvas = document.querySelector('footer canvas') as HTMLCanvasElement;
    return { width: canvas.width, clientWidth: canvas.clientWidth };
  });
  expect(footerCanvas.width).toBeLessThanOrEqual(Math.ceil(footerCanvas.clientWidth / 4) + 1);

  const mobileContext = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 2,
  });
  try {
    const mobilePage = await mobileContext.newPage();
    const mobileScripts: string[] = [];
    mobilePage.on('request', request => {
      if (request.resourceType() === 'script') mobileScripts.push(new URL(request.url()).pathname);
    });
    await mobilePage.goto('http://127.0.0.1:4173/', { waitUntil: 'load' });
    await mobilePage.waitForTimeout(1800);
    expect(mobileScripts.some(path => path.includes('lenis'))).toBe(false);
    await expect(mobilePage.locator('html')).not.toHaveClass(/lenis-active/);
  } finally {
    await mobileContext.close();
  }
});

test('every route exposes one main landmark, text-tide uses GPU opacity without clipping, and FREE shimmers only while visible', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/', { waitUntil: 'load' });
  await page.waitForTimeout(300);

  const animationReport = await page.evaluate(() => {
    const firstLine = document.querySelector('#top h1 > span:first-child')!;
    const badge = firstLine.querySelector('span')!;
    const tide = document.querySelector('#top h1 .text-tide')!;
    const tideStyle = getComputedStyle(tide);
    const animations = document.getAnimations().map(animation => {
      const effect = animation.effect as KeyframeEffect | null;
      const keyframes = effect?.getKeyframes() ?? [];
      const props = keyframes.flatMap(frame => Object.keys(frame)).filter(key => !['offset', 'easing', 'composite', 'computedOffset'].includes(key));
      return {
        target: (effect?.target as HTMLElement | null)?.className ?? '',
        pseudo: effect?.pseudoElement ?? '',
        props,
      };
    });
    return {
      mainCount: document.querySelectorAll('main').length,
      tideCount: document.querySelectorAll('.text-tide').length,
      tideBg: tideStyle.backgroundColor,
      tideOverflow: tideStyle.overflow,
      badgeBottom: badge.getBoundingClientRect().bottom,
      tideTop: tide.getBoundingClientRect().top,
      wakeWidthAtLoad: (document.querySelector('[data-testid="ascii-wake"]') as HTMLCanvasElement).width,
      animations,
    };
  });
  expect(animationReport.mainCount).toBe(1);
  expect(animationReport.tideCount).toBe(3);
  expect(animationReport.tideBg).toBe('rgba(0, 0, 0, 0)');
  expect(animationReport.tideOverflow).not.toBe('hidden');
  expect(animationReport.badgeBottom).toBeLessThanOrEqual(animationReport.tideTop + 1);
  expect(animationReport.wakeWidthAtLoad).toBe(300);
  expect(animationReport.animations.length).toBeGreaterThanOrEqual(3);
  for (const animation of animationReport.animations) {
    expect(animation.props).not.toContain('backgroundPosition');
    expect(animation.props).not.toContain('backgroundPositionX');
    expect(animation.props).not.toContain('backgroundPositionY');
  }

  // Verify FREE (ASCIIWake) animates ambiently when scrolled into view with zero hover/click, and pauses off-screen.
  const wake = page.getByTestId('ascii-wake');
  await wake.scrollIntoViewIfNeeded();
  await page.waitForTimeout(250);
  const frameA = await wake.evaluate(el => (el as HTMLCanvasElement).toDataURL());
  await page.waitForTimeout(500);
  const frameB = await wake.evaluate(el => (el as HTMLCanvasElement).toDataURL());
  expect(frameB, 'FREE ambient wave must change pixels over 500ms while visible').not.toBe(frameA);

  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(250);
  const offA = await wake.evaluate(el => (el as HTMLCanvasElement).toDataURL());
  await page.waitForTimeout(500);
  const offB = await wake.evaluate(el => (el as HTMLCanvasElement).toDataURL());
  expect(offB, 'FREE must pause rendering once scrolled off-screen').toBe(offA);

  for (const route of ['/download', '/terms', '/privacy', '/studio', '/guides', '/guides/free-circleboom-alternatives-2026', '/this-branch-was-pruned']) {
    await page.goto(route, { waitUntil: 'networkidle' });
    await expect(page.locator('main')).toHaveCount(1);
  }
});

test('guides index and all guide pages render cleanly with zero overflow, axe pass, and zero index bundle leaks', async ({ page }) => {
  const { readdirSync, readFileSync } = await import('node:fs');
  const { resolve } = await import('node:path');
  const guideSource = readFileSync(resolve('web/src/guides-content.ts'), 'utf8');
  const guideSlugs = [...guideSource.matchAll(/^\s*slug:\s*'([a-z0-9-]+)'/gm)].map(match => match[1]);
  expect(guideSlugs.length).toBe(6);

  const assetDir = resolve('dist/web/assets');
  const assets = readdirSync(assetDir);
  const entryBundle = assets.find(file => /^index-.*\.js$/.test(file));
  const guidesChunk = assets.find(file => /^guides-content-.*\.js$/.test(file));
  expect(entryBundle).toBeTruthy();
  expect(guidesChunk).toBeTruthy();
  const entryCode = readFileSync(resolve(assetDir, entryBundle!), 'utf8');
  expect(entryCode).not.toContain('free Circleboom alternatives in 2026');
  expect(entryCode).not.toContain('Short Answer');
  expect(entryCode).not.toContain('unusual activity locks');
  for (const slug of guideSlugs) expect(entryCode).not.toContain(slug);

  const homeScripts: string[] = [];
  let capturedHome = false;
  page.on('request', request => {
    if (!capturedHome && request.resourceType() === 'script') homeScripts.push(new URL(request.url()).pathname);
  });
  await page.goto('/', { waitUntil: 'load' });
  capturedHome = true;
  expect(homeScripts.some(item => /Guide|guides-content/.test(item))).toBe(false);
  await expect(page.locator('footer').getByRole('link', { name: 'guides', exact: true })).toHaveAttribute('href', '/guides');

  const guideRoutes = ['/guides', ...guideSlugs.map(slug => `/guides/${slug}`)];
  for (const width of [1440, 360]) {
    await page.setViewportSize({ width, height: width === 360 ? 844 : 900 });
    for (const route of guideRoutes) {
      await page.goto(route, { waitUntil: 'networkidle' });
      await expect(page.locator('main')).toHaveCount(1);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
      expect(overflow, `${route} horizontal overflow at ${width}px`).toBe(true);

      await page.addScriptTag({ path: axePath });
      const results = await page.evaluate(async () => {
        const axe = (window as unknown as { axe: { run: () => Promise<{ violations: { id: string; impact: string | null; nodes: unknown[] }[] }> } }).axe;
        return axe.run();
      });
      const serious = results.violations.filter(item => ['serious', 'critical'].includes(item.impact ?? ''));
      expect(serious, `${route} axe at ${width}px`).toEqual([]);
    }
  }
});
