import { chromium, expect } from '@playwright/test';
import { mkdtemp, mkdir, rm, readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import https from 'node:https';

const extensionPath = resolve('.output/chrome-mv3');
const profile = await mkdtemp(join(tmpdir(), 'bonsai-extension-'));
await mkdir('.qa', { recursive: true });
await mkdir('.qa/tls', { recursive: true });
if (!existsSync('.qa/tls/key.pem') || !existsSync('.qa/tls/cert.pem')) {
  execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', '.qa/tls/key.pem', '-out', '.qa/tls/cert.pem', '-days', '1', '-subj', '/CN=x.com'], { stdio: 'ignore' });
}
const graphRequests = [];
const errors = [];
let context;

const graphqlUser = (handle, followers = 420, followedBy = false) => ({
  __typename: 'User', rest_id: `id-${handle}`, is_blue_verified: false,
  legacy: { screen_name: handle, name: handle === 'builder' ? 'Builder Person' : 'XHR User', description: 'Building useful tools.', profile_image_url_https: '', followers_count: followers, friends_count: 120, statuses_count: 981, created_at: '2021', followed_by: followedBy },
});
const followingPayload = { data: { user: { result: { timeline: { timeline: { instructions: [{ entries: [{ content: { itemContent: { user_results: { result: graphqlUser('builder') } } } }] }] } } } } } };
const followingHtml = `<!doctype html><html><head><title>Following fixture</title></head><body style="min-height:500vh">
  <div data-testid="UserCell"><a href="/builder"><div>Builder Person</div><div>@builder</div></a><div data-testid="UserDescription">Building useful tools.</div></div>
  <div data-testid="UserCell"><a href="/mutual"><div>Mutual Friend</div><div>@mutual</div></a><span data-testid="userFollowIndicator">Follows you</span></div>
  <script>
    window.__fixtureReady = false;
    window.addEventListener('load', () => setTimeout(async () => {
      await fetch('https://x.com/graphql/test/Following').then(response => response.json());
      await new Promise(resolve => { const xhr = new XMLHttpRequest(); xhr.open('GET', 'https://x.com/graphql/test/UserByScreenName'); xhr.responseType = 'json'; xhr.onload = () => resolve(xhr.response); xhr.send(); });
      window.__fixtureReady = true;
    }, 100));
  </script></body></html>`;
const profileHtml = (handle) => `<!doctype html><html><head><title>Profile fixture</title></head><body><script>window.__clickCount = 0; document.addEventListener('click', () => window.__clickCount++);</script><main><div data-testid="primaryColumn"><button data-testid="123-unfollow" aria-label="Following @${handle}">Following</button><button data-testid="confirmationSheetConfirm">Unfollow</button><button data-testid="123-follow" hidden aria-label="Follow @${handle}">Follow</button></div></main></body></html>`;

const server = https.createServer({ key: await readFile('.qa/tls/key.pem'), cert: await readFile('.qa/tls/cert.pem') }, (request, response) => {
  const url = new URL(request.url ?? '/', 'https://x.com');
  if (url.pathname.includes('/graphql/')) {
    graphRequests.push(url.href);
    const payload = url.pathname.endsWith('/Following') ? followingPayload : { data: { userByScreenName: { result: graphqlUser('xhruser', 840) } } };
    response.writeHead(200, { 'Content-Type': 'application/json' });
    response.end(JSON.stringify(payload));
    return;
  }
  response.writeHead(200, { 'Content-Type': 'text/html' });
  response.end(url.pathname === '/demo/following' ? followingHtml : profileHtml(url.pathname.slice(1)));
});
await new Promise(resolveListen => server.listen(4443, '127.0.0.1', resolveListen));

try {
  context = await chromium.launchPersistentContext(profile, {
    headless: false,
    viewport: { width: 430, height: 900 },
    args: [`--disable-extensions-except=${extensionPath}`, `--load-extension=${extensionPath}`, '--host-resolver-rules=MAP x.com 127.0.0.1:4443', '--ignore-certificate-errors'],
  });
  context.on('page', page => page.on('pageerror', error => errors.push(error.message)));

  const worker = context.serviceWorkers()[0] || await context.waitForEvent('serviceworker', { timeout: 15_000 });
  const extensionId = worker.url().split('/')[2];
  const following = await context.newPage();
  following.on('pageerror', error => errors.push(error.message));
  await following.goto('https://x.com/demo/following');
  await expect.poll(() => following.evaluate(() => window.__fixtureReady), { timeout: 15_000 }).toBe(true);

  const readState = () => worker.evaluate(async () => (await chrome.storage.local.get('bonsai-state-v1'))['bonsai-state-v1']);
  await expect.poll(async () => (await readState())?.accounts?.length ?? 0, { timeout: 15_000 }).toBe(2);
  const requestsAfterCapture = graphRequests.length;

  const panel = await context.newPage();
  panel.on('pageerror', error => errors.push(error.message));
  await panel.goto(`chrome-extension://${extensionId}/sidepanel.html`);
  const tabId = await worker.evaluate(async () => (await chrome.tabs.query({ url: 'https://x.com/demo/following' }))[0]?.id);
  const response = await panel.evaluate(async id => chrome.runtime.sendMessage({ type: 'scan:start', tabId: id }), tabId);
  expect(response.ok).toBe(true);
  await expect.poll(async () => (await readState())?.accounts?.length ?? 0, { timeout: 20_000 }).toBe(3);
  await panel.evaluate(() => chrome.runtime.sendMessage({ type: 'scan:stop' }));
  expect(graphRequests.length).toBe(requestsAfterCapture);

  const captured = await readState();
  expect(captured.accounts.find(account => account.handle === 'builder')).toMatchObject({ followersCount: 420, statusesCount: 981 });
  expect(captured.accounts.find(account => account.handle === 'xhruser')).toMatchObject({ followersCount: 840 });
  expect(captured.accounts.find(account => account.handle === 'mutual')).toMatchObject({ followsYou: true, sources: ['dom'] });

  for (const message of [{ type: 'account:triage', handle: 'builder', verdict: 'cut' }, { type: 'account:triage', handle: 'xhruser', verdict: 'cut' }, { type: 'autopilot:queue' }]) {
    const result = await panel.evaluate(async item => chrome.runtime.sendMessage(item), message);
    expect(result.ok, JSON.stringify(result)).toBe(true);
  }

  const blockedStart = await panel.evaluate(() => chrome.runtime.sendMessage({ type: 'autopilot:start' }));
  expect(blockedStart.ok).toBe(false);
  expect(blockedStart.error).toMatch(/safety notes/i);

  const liveSettings = (await readState()).settings;
  const practice = await panel.evaluate(async settings => chrome.runtime.sendMessage({ type: 'settings:update', settings: { ...settings, simulationMode: true } }), liveSettings);
  expect(practice.ok, JSON.stringify(practice)).toBe(true);
  const started = await panel.evaluate(() => chrome.runtime.sendMessage({ type: 'autopilot:start' }));
  expect(started.ok, JSON.stringify(started)).toBe(true);
  await expect.poll(async () => (await readState())?.history?.length ?? 0, { timeout: 30_000 }).toBe(1).catch(async error => {
    console.log('Autopilot failure state:', JSON.stringify(await readState(), null, 2));
    throw error;
  });
  const firstTabId = (await readState()).autopilot.managedTabId;
  expect(firstTabId, 'Managed tab must survive the completed action for reuse').not.toBeNull();
  const secondStart = await panel.evaluate(() => chrome.runtime.sendMessage({ type: 'autopilot:start' }));
  expect(secondStart.ok).toBe(true);
  await expect.poll(async () => (await readState())?.history?.length ?? 0, { timeout: 30_000 }).toBe(2);
  const finalState = await readState();
  expect(finalState.autopilot.managedTabId).toBe(firstTabId);
  console.log('Recorded action detail:', finalState.history[0]?.detail, finalState.activity?.[0]?.message);
  const managedPage = context.pages().find(page => page.url() === 'https://x.com/xhruser');
  expect(managedPage).toBeDefined();
  expect(finalState.history.map(entry => entry.action)).toEqual(['dry-run', 'dry-run']);
  expect(finalState.onboarding.practiced).toBe(true);
  expect(finalState.settings.simulationMode).toBe(true);
  expect(await managedPage.evaluate(() => window.__clickCount)).toBe(0);

  await panel.getByRole('tab', { name: /Done/ }).click();
  await expect(panel.locator('.trim-card')).toHaveCount(2);
  await panel.screenshot({ path: '.qa/extension-real-done.png', fullPage: true });
  expect(errors).toEqual([]);
  console.log(JSON.stringify({ ok: true, extensionId, graphqlRequestsFromFixture: graphRequests.length, extraGraphQLRequestsFromExtension: graphRequests.length - requestsAfterCapture, accounts: finalState.accounts.map(account => ({ handle: account.handle, sources: account.sources, followsYou: account.followsYou })), historyAction: finalState.history[0].action, managedTabClicks: 0, pageErrors: errors.length }, null, 2));
} catch (error) {
  console.error(error);
  if (context) await Promise.all(context.pages().map((page, index) => page.screenshot({ path: `.qa/extension-failure-${index}.png`, fullPage: true }).catch(() => undefined)));
  process.exitCode = 1;
} finally {
  if (context) await context.close();
  await new Promise(resolveClose => server.close(resolveClose));
  await rm(profile, { recursive: true, force: true });
  await rm('.qa/tls', { recursive: true, force: true });
}
