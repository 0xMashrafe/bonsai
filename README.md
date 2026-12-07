# Bonsai

A local-first Chrome side panel for curating your X following list. Bonsai reads the profiles X already loads, lets any AI suggest Keep, Cut, or Unsure, and trims only the accounts you approve at a slow, human pace.

**Site:** [bonsai-x.vercel.app](https://bonsai-x.vercel.app) · **Repository:** [github.com/0xMashrafe/bonsai](https://github.com/0xMashrafe/bonsai) · **Releases:** [latest](https://github.com/0xMashrafe/bonsai/releases/latest)

## Install

1. Download and unzip `bonsai-chrome.zip`.
2. Open `chrome://extensions`, enable **Developer mode**, choose **Load unpacked**, and select the extracted folder.
3. Open `x.com/<your-handle>/following` and click the Bonsai toolbar icon.

New installs open in Live mode, but nothing can run until you read the three safety notes and press **Got it, start trimming**. Practice mode is one toggle away in Settings. Mutuals are locked automatically.

## Privacy

Profiles and decisions stay in `chrome.storage.local`. The extension has no account, subscription, silent pings, download beacons, or automatic crash reports. Optional AI provider calls go directly from your browser to the provider you choose.

The website counts anonymous downloads (version, source, time; no IP address is stored) so the project can tell whether a release is being used. The site also stores a locally muted-sound preference. If you choose **Report an issue** in the extension, the exact previewed text is sent only after you press **Send report**; handles, profile links, email addresses, and bios are removed first. Read the full [privacy policy](https://bonsai-x.vercel.app/privacy) and [terms](https://bonsai-x.vercel.app/terms). The extension ships its fonts locally and makes no runtime request to Google Fonts.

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

The site downloads the packaged `/downloads/bonsai-chrome.zip` directly. The release workflow also publishes the same archive as `bonsai-chrome.zip` on GitHub Releases.

## License

Licensed under the [Functional Source License, Version 1.1, MIT Future License](./LICENSE.md) (`FSL-1.1-MIT`). Free to use, inspect, and modify. Commercial competing products are prohibited. Converts to MIT two years after each release.

Copyright 2026 0xMashrafe.

## Credits

The ASCII wake motion on the launch site is adapted from Bencho's "ASCII wake" block by Lorenzo Cabra, used under the MIT licence. The copyright notice is kept in `web/src/components/bonsai/dither.tsx`.

X, ChatGPT, Claude, Gemini, Grok, and DeepSeek belong to their makers. Bonsai is independent.
