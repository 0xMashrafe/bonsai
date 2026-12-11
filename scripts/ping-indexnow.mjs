import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const HOST = 'bonsai-x.vercel.app';
const BASE_URL = `https://${HOST}`;
const TIMEOUT_MS = 15_000;
const KEY_PATTERN = /^([a-f0-9]{32})\.txt$/;
function loadGuideRoutes() {
  const source = readFileSync(resolve('web/src/guides-content.ts'), 'utf8');
  return [...source.matchAll(/^\s*slug:\s*'([a-z0-9-]+)'/gm)].map(match => `/guides/${match[1]}`);
}

const URL_LIST = [
  `${BASE_URL}/`,
  `${BASE_URL}/download`,
  `${BASE_URL}/guides`,
  ...loadGuideRoutes().map(route => `${BASE_URL}${route}`),
  `${BASE_URL}/studio`,
  `${BASE_URL}/privacy`,
  `${BASE_URL}/terms`,
];

function loadIndexNowKey() {
  const publicDir = resolve('web/public');
  const matches = readdirSync(publicDir)
    .map(file => file.match(KEY_PATTERN))
    .filter(Boolean);

  if (matches.length !== 1) {
    throw new Error(`Expected exactly 1 32-hex IndexNow key file in web/public/, found ${matches.length}.`);
  }

  const [filename, key] = matches[0];
  const contents = readFileSync(resolve(publicDir, filename), 'utf8').trim();
  if (contents !== key) {
    throw new Error(`Key file web/public/${filename} body does not match filename key.`);
  }
  return key;
}

async function fetchWithTimeout(url, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function verifyLiveEndpoints(key) {
  const endpoints = [
    `${BASE_URL}/${key}.txt`,
    `${BASE_URL}/sitemap.xml`,
    `${BASE_URL}/robots.txt`,
    `${BASE_URL}/llms.txt`,
    `${BASE_URL}/llms-full.txt`,
    `${BASE_URL}/google88d53647adbebf4c.html`,
  ];

  const results = [];
  let allHealthy = true;

  for (const url of endpoints) {
    try {
      const response = await fetchWithTimeout(url);
      const body = await response.text();
      let ok = response.status === 200;
      let detail = `HTTP ${response.status}`;

      if (ok && url.endsWith(`/${key}.txt`) && body.trim() !== key) {
        ok = false;
        detail = `HTTP 200 (body mismatch)`;
      }

      if (!ok) allHealthy = false;
      results.push({ url, ok, status: response.status, detail });
      console.log(`${ok ? 'PASS' : 'FAIL'}  ${detail.padEnd(10)} ${url}`);
    } catch (error) {
      allHealthy = false;
      const message = error instanceof Error ? error.message : String(error);
      results.push({ url, ok: false, status: 0, detail: message });
      console.log(`FAIL  ERROR      ${url} (${message})`);
    }
  }

  return { allHealthy, results, count: endpoints.length };
}

async function submitIndexNow(key) {
  const payload = {
    host: HOST,
    key,
    keyLocation: `${BASE_URL}/${key}.txt`,
    urlList: URL_LIST,
  };

  const response = await fetchWithTimeout('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'content-type': 'application/json; charset=utf-8' },
    body: JSON.stringify(payload),
  });
  const text = (await response.text()).trim();
  const accepted = response.status === 200 || response.status === 202;
  return { status: response.status, accepted, body: text };
}

async function main() {
  const key = loadIndexNowKey();
  console.log(`Using IndexNow key: ${key}`);
  console.log('Checking live SEO endpoints...');

  const { allHealthy, count } = await verifyLiveEndpoints(key);
  if (!allHealthy) {
    console.error('\nSummary: FAIL (one or more live SEO endpoints did not return valid HTTP 200).');
    process.exitCode = 1;
    return;
  }

  console.log(`\nSubmitting ${URL_LIST.length} URLs to IndexNow...`);
  const indexNow = await submitIndexNow(key);
  const bodyNote = indexNow.body ? ` - ${indexNow.body}` : '';
  console.log(`${indexNow.accepted ? 'PASS' : 'FAIL'}  HTTP ${indexNow.status} https://api.indexnow.org/indexnow${bodyNote}`);

  if (!indexNow.accepted) {
    console.error('\nSummary: FAIL (IndexNow submission was rejected).');
    process.exitCode = 1;
    return;
  }

  console.log(`\nSummary: PASS (all ${count} SEO endpoints returned 200; IndexNow accepted ${URL_LIST.length} URLs with HTTP ${indexNow.status}).`);
}

main().catch(error => {
  console.error(`FAIL  ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
});
