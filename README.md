# Bonsai

Bonsai is an open-source, local-first feed curation studio for X. Passively understand who you follow, decide with your own AI workflow, and prune slowly with visible safety guardrails.

## What is included

- **Chrome/Brave MV3 extension** built with WXT, React, TypeScript, and Tailwind 4.
- **Four-tab side-panel studio:** Scan, Curate, Autopilot, and History.
- **Passive capture:** a MAIN-world fetch/XHR observer plus an isolated DOM fallback. Bonsai makes no additional X GraphQL requests.
- **Two AI paths:** a free copy/paste prompt bridge and optional direct BYOK scoring through OpenRouter, OpenAI, Gemini’s OpenAI-compatible endpoint, or local Ollama.
- **Durable safety engine:** serialized storage writes, active hours, jittered schedules, managed-tab reuse, post-action verification, and a 24-hour circuit breaker.
- **Portable data:** versioned JSON backups, CSV history export, and profile snapshots with Re-follow links.
- **Static launch site:** an interactive demo using the real studio components, generated-manifest inspector, install guide, local ZIP download, and optional GitHub latest-release lookup.

X changes its private GraphQL responses and DOM often. Centralized selectors and tolerant parsing fail closed, but **live compatibility and a logged-in on-account Dry Run still need to be checked before enabling Live Mode**.

## Install in 3 steps

1. Download and unzip `bonsai-chrome.zip` from the packaged launch site, `dist/bonsai-chrome.zip`, or a configured GitHub Release.
2. Open `chrome://extensions`, enable **Developer mode**, then choose **Load unpacked** and select the unzipped folder.
3. Open your own `https://x.com/<handle>/following` page and click the Bonsai toolbar icon.

Real installs start empty with **Dry Run on**. Live Mode requires one completed Dry Run and a separate acknowledgement.

## Development

Requires Node 22+ and npm.

```bash
npm install
npx playwright install chromium
npm test
npm run build
npm run build:web
npm run dev:web
```

- `.output/chrome-mv3/`: unpacked extension.
- `dist/web/`: production launch site with `/`, `/studio`, and a branded 404 fallback.
- `dist/bonsai-chrome.zip`: installable extension archive.
- `web/public/manifest.json`: generated production manifest used by the permissions inspector.

### Verification

```bash
npm run check           # TypeScript, all Vitest suites, extension build, site build
npm run test:e2e        # 7 Chromium interaction, mobile, overflow, and axe checks
npm run test:extension  # actual unpacked MV3 extension, headed Chromium
npm run package         # WXT ZIP + local download + static site + 404.html
```

`npm run test:extension` requires `openssl` and a display. It forces `x.com` to a local HTTPS fixture, then verifies:

- fetch and XHR response capture;
- DOM fallback and mutual protection;
- no additional GraphQL requests from Bonsai;
- serialized near-simultaneous writes;
- one managed tab reused across two Dry Runs;
- zero managed-tab clicks and zero page errors.

The test never needs an X login or real account data. It does not prove current production X selectors or schemas.

### Packaging and deployment

```bash
npm run package
```

`vercel.json` uses the same command and serves `dist/web`. SPA rewrites are included for Vercel and Netlify. Deploy only when you are ready to choose the public URL and repository.

Set `VITE_GITHUB_REPO=owner/repository` at build time to enable latest-release lookup. Without it, the site uses its packaged local ZIP and never invents a repository, stars, or release data. The canonical URL is derived from the site’s actual host at runtime.

## Permission transparency

| Permission | Why Bonsai needs it |
| --- | --- |
| `storage` | Keep accounts, decisions, settings, API keys, queue state, and history on this device. |
| `alarms` | Resume the paced queue after an MV3 service worker sleeps or the browser restarts. |
| `tabs` | Detect your Following page, open it, and reuse one managed X tab. |
| `sidePanel` | Keep the studio docked beside X. |
| `https://x.com/*` | Run the passive scanner and explicitly approved unfollow workflow on X. |

Optional provider origins are requested only for BYOK auto-scoring. Keys are stored only in `chrome.storage.local` and masked in the UI. Backups exclude keys by default. Any provider you configure receives the public profile fields in the batches you run.

There is **zero analytics, zero telemetry, zero Bonsai backend, and zero hardcoded whitelist**. The scanner observes eligible responses already arriving in the page. The site’s optional GitHub release lookup is unrelated to extension operation.

## Safety and X Terms

Dry Run is the default. Mutuals and whitelisted accounts are protected before every queued action. Bonsai uses hourly/daily budgets, active hours, randomized waits, post-click checks, and an automatic 24-hour circuit breaker. Restored backups and execution-setting changes pause the queue; restore also forces a fresh Dry Run and Live acknowledgement. These measures reduce avoidable risk; they do not make automation officially supported by X or guarantee that an account avoids restrictions.

Automating unfollows may conflict with X’s current rules or trigger rate limits. Review X’s Terms and automation rules yourself. You are responsible for every Live Mode action.

A **Re-follow** link is a convenience, not an automated or guaranteed undo.

## AI curation

The no-cost workflow copies a prompt and up to 50 unscored profiles, then validates returned JSON, including markdown-fenced replies. Optional BYOK runs sequential batches of 40. Keep, Unscored, Unsure, mutual, and whitelisted accounts never enter the cut queue.

## License

MIT. X is a trademark of its respective owner; Bonsai is independent and unaffiliated.
