# Bonsai

A local-first studio for curating your X following list. Passive profile capture, optional AI triage, and carefully paced unfollow workflows in a Chrome/Brave side panel.

**Site:** [bonsai-x.vercel.app](https://bonsai-x.vercel.app) · **Extension:** [Latest release](https://github.com/0xMashrafe/bonsai/releases/latest)

## Install

1. Download and unzip `bonsai-chrome.zip` from the latest release.
2. Open `chrome://extensions`, enable **Developer mode**, choose **Load unpacked**, and select the extracted folder.
3. Open `x.com/<your-handle>/following` and click the Bonsai toolbar icon. Start with **Dry Run**.

## Develop

```bash
npm install
npx playwright install chromium
npm run check
npm run package
```

- Extension output: `.output/chrome-mv3/`
- Installable ZIP: `dist/bonsai-chrome.zip`
- Static site: `dist/web/`
- Extension smoke test: `npm run test:extension`

Every push to `main` deploys automatically to Vercel. X’s private schemas and DOM can change, so complete an on-account Dry Run before enabling Live Mode. Automation is never guaranteed to be safe or compliant with X’s current rules.

## License

Licensed under the [Functional Source License, Version 1.1, MIT Future License](./LICENSE.md) (`FSL-1.1-MIT`). Free to use, inspect, and modify—commercial competing products are prohibited. Converts to MIT two years after each release.

Copyright 2026 0xMashrafe
