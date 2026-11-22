# Bonsai

Bonsai is an open-source, local-first feed curation studio for X. Passively understand who you follow, decide with your own AI workflow, and prune slowly with safety guardrails.

## Surfaces

- `entrypoints/sidepanel/`: the Chrome/Brave side-panel studio.
- `entrypoints/x-sniffer.content.ts`: passive MAIN-world response observer. It makes no network requests.
- `entrypoints/x-bridge.content.ts`: isolated scanner, DOM fallback, and action bridge.
- `entrypoints/background.ts`: durable scan/autopilot state machine.
- `web/`: interactive open-source launch site and offline demo.

This repository is under active development. X changes its private GraphQL responses and DOM often; centralized selectors and tolerant parsing are deliberate, but live behavior must be checked on your own account before enabling Live Mode.

## Install a release (3 steps)

1. Download and unzip `bonsai-chrome.zip` from the launch site or a GitHub Release.
2. Open `chrome://extensions`, enable **Developer mode**, then choose **Load unpacked**.
3. Select the unzipped folder, open your own `https://x.com/<handle>/following` page, and click the Bonsai toolbar icon.

Start with **Dry Run**. Bonsai defaults to it and never enables Live Mode without an explicit confirmation and a successful dry run.

## Development

Requires Node 22+.

```bash
npm install
npm test
npm run build
npm run build:web
```

- `.output/chrome-mv3/` is the unpackaged extension.
- `dist/web/` is the static launch site.
- `npm run dev:web` starts the interactive site locally.
- `npm run zip` creates the installable extension archive in `.output/`.
- `npm run test:e2e` runs the browser interaction checks after starting the web server.

## Permission transparency

| Permission | Why Bonsai needs it |
| --- | --- |
| `storage` | Keep accounts, decisions, settings, API keys, queue state, and history on this device. |
| `alarms` | Resume the paced queue after an MV3 service worker sleeps or the browser restarts. |
| `tabs` | Detect your Following page, open your Following page, and reuse one managed X tab. |
| `sidePanel` | Keep the studio docked beside X. |
| `https://x.com/*` | Run the read-only scanner and explicitly approved unfollow workflow on X. |

Optional API-provider origins are requested only when you configure BYOK auto-scoring. API keys are stored only in `chrome.storage.local`; they are never sent to Bonsai because Bonsai has no server. Any AI provider you configure receives the account profiles included in its scoring batch.

There is **zero analytics, zero telemetry, zero backend, and zero hardcoded whitelist**. The passive sniffer observes X responses already arriving in the page and does not add API requests. The launch site’s optional GitHub release lookup is unrelated to extension operation.

## Safety and X Terms

Dry Run is the default. Mutuals and whitelisted accounts are protected before every queued action. Bonsai uses hourly/daily budgets, active hours, randomized waits, post-action checks, and an automatic 24-hour circuit breaker. These reduce risk; they do not make automation officially supported by X or guarantee that an account will avoid restrictions. Automating unfollows may conflict with X’s current rules or trigger rate limits. Review X’s Terms and automation rules yourself. You are responsible for every Live Mode action.

A **Re-follow** link is a convenience, not an automated or guaranteed undo. X does not expose an official undo operation to this extension.

## AI curation

The no-cost workflow copies a prompt and up to 50 unscored profiles, then accepts the returned JSON after validation. Optional BYOK supports OpenRouter, OpenAI, Gemini’s OpenAI-compatible endpoint, and local Ollama in sequential batches of 40. Bonsai never treats an unscored or `unsure` verdict as approval to unfollow.

## License

MIT. X is a trademark of its respective owner; Bonsai is independent and unaffiliated.
