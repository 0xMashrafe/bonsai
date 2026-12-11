# Bonsai

**Free Chrome extension to unfollow dead, noisy, and off-topic X (Twitter) accounts safely.**

Runs right on your computer. No $30/mo paywall after scanning. No handing over your login. No fast scripts that lock your account.

[**Download Free for Chrome**](https://bonsai-x.vercel.app/download) · [**Try Live Studio (No Install)**](https://bonsai-x.vercel.app/studio) · [**X Cleanup Guides**](https://bonsai-x.vercel.app/guides) · [**Latest Release**](https://github.com/0xMashrafe/bonsai/releases/latest)

[![Bonsai Chrome extension preview for cleaning your X following list](https://bonsai-x.vercel.app/og-image.png)](https://bonsai-x.vercel.app)

---

## How Did You End Up Following 1,500+ People?

Nobody wakes up planning to follow 1,500 accounts. It just sneaks up on you: three old hobbies, a dozen giveaway threads, and people who quietly stopped posting in 2022. Now your Following tab feels like a crowded group chat where you only recognize ten faces.

Try to clean it up, and you usually hit two bad options:

1. **Cloud unfollow apps** that ask to connect your account, scan your list, and then slap a $30/mo paywall on the actual Unfollow button.
2. **Random console scripts** that fire 40 unfollows a minute and speedrun an unusual-activity lock before your coffee gets cold.

**Bonsai trims your list the way you trim an actual bonsai tree: slowly, carefully, and right in front of you.** It lives in a Chrome side panel on your computer, reads only the profiles X already loads on screen, lets you sort signal from noise with the AI you already use (ChatGPT, Claude, Gemini, Grok, or DeepSeek), and unfollows only the accounts you approve at a calm, human pace.

---

## Bonsai vs. The Usual Options

| | **Bonsai (Free)** | **Cloud Unfollow Apps** | **Console Scripts** |
| :--- | :--- | :--- | :--- |
| **Price** | **$0 forever** | Free scan, $10 to $45/mo to unfollow | Free |
| **Your X account** | Never leaves your open browser tab | Connected to remote servers via OAuth | Untrusted code runs inside your session |
| **Your friends** | Mutuals locked **Keep** automatically | Often cuts non-followers blindly | Zero protection |
| **Account safety** | Calm daytime pace (~25 to 40/day) + auto-pause | Cloud bursts or paid API caps | High chance of account locks |
| **Test drive** | Built-in **Practice Mode** + web studio | Sign in and grant access first | Straight into live unfollows |

---

## Designed So You Don't Regret Clicking Start

* **Your friends stay untouched:** Anyone who follows you back is locked **Keep** by default, so a quiet friend or coworker never gets caught in a cleanup.
* **Slow on purpose:** Defaults to ~40 unfollows a day on Safe (~25/day on Gentle, hard-capped at 100/day) during daytime hours, and automatically pauses for 24 hours if X slows down.
* **Nothing runs behind your back:** Fresh installs show three short safety notes and wait for you to press **Got it, start trimming**. Want to test everything with zero risk? Flip on **Practice Mode** in Settings and rehearse first.
* **Keep the writers you actually read:** Great writers and researchers rarely follow back. Bonsai sorts by signal instead of blindly punishing anyone with a low follow-back ratio.
* **Receipts for every trim:** Every unfollowed handle stays logged on your computer so you can review your list, move a card back to Review, or jump straight to their X profile.

---

## Up and Running in 60 Seconds

Works on desktop **Chrome, Brave, Edge, and Arc**. Want to poke around before downloading anything? Open the [**Live Studio**](https://bonsai-x.vercel.app/studio) right in your browser.

1. Download **`bonsai-chrome.zip`** from [**bonsai-x.vercel.app/download**](https://bonsai-x.vercel.app/download) (or [**GitHub Releases**](https://github.com/0xMashrafe/bonsai/releases/latest)) and unzip it.
2. Open `chrome://extensions` in your browser and switch on **Developer mode** (top right).
3. Click **Load unpacked** and pick the unzipped folder.
4. Open `x.com/<your-handle>/following` and click the Bonsai icon in your toolbar.

---

## Don't Take Our Word for It (Privacy)

Bonsai has **no backend server, no login, no subscription, no hidden tracking, and no silent crash reports.**

* Scanned profiles, notes, and trim choices stay strictly inside Chrome's storage on your own computer.
* Optional AI sorting goes straight from your browser to the AI you pick (or you can copy and paste into a chat tab you already have open).
* Fonts ship inside the extension, so it never even pings Google Fonts.
* **Opt-in bug reports:** If you hit **Report an issue**, handles, profile links, emails, and bios are stripped out first, and nothing leaves your machine until you read the exact text and press **Send report**.
* **Website basics:** The website counts anonymous release downloads (version, source, timestamp; no IP address saved) and remembers if you muted site sounds. Full details in the [Privacy Policy](https://bonsai-x.vercel.app/privacy) and [Terms](https://bonsai-x.vercel.app/terms).

**Verify it yourself in 30 seconds:** Open `chrome://extensions`, turn on Developer mode, click **Inspect views: service worker** on Bonsai, and watch the **Network** tab while using X.

---

## Honest Trade-Offs (No Hype)

* **Desktop Chromium only:** Phone apps (iOS/Android) and Safari cannot run Chrome side-panel extensions.
* **Manual ZIP install for now:** Until a Chrome Web Store page ships, you load the unzipped folder yourself (which also lets you read every file before running it).
* **No overnight 4,000-account wipe:** If you want to nuke thousands of accounts tonight regardless of lock risk, Bonsai won't do it. Pruning a huge list takes days or weeks on purpose so your account stays healthy.

---

## Practical X Cleanup Guides

Straight, no-fluff guides on X rate limits, fixing a noisy feed, and staying safe:

* [How to Unfollow Inactive Accounts on X Safely (2026 Limits & Pacing)](https://bonsai-x.vercel.app/guides/how-to-unfollow-inactive-accounts-on-x-safely)
* [Why Your X Feed Feels Broken After Years of Following (and How to Reset It)](https://bonsai-x.vercel.app/guides/why-your-x-feed-feels-broken-after-years-of-following)
* [Free Circleboom Alternatives for X Cleanup in 2026: An Honest Breakdown](https://bonsai-x.vercel.app/guides/free-circleboom-alternatives-2026)
* [Local Chrome Extensions vs. Cloud OAuth X Tools: Security Teardown](https://bonsai-x.vercel.app/guides/local-chrome-extensions-vs-oauth-x-tools)
* [How to Audit Your X Following List Without Unfollowing Friends](https://bonsai-x.vercel.app/guides/how-to-audit-your-x-following-without-unfollowing-friends)
* [Why Pasting Console Unfollow Scripts Locks X Accounts (and How to Recover)](https://bonsai-x.vercel.app/guides/why-pasting-console-unfollow-scripts-gets-x-accounts-locked)

---

<details>
<summary><strong>For developers: build and test from source</strong></summary>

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

The launch site serves the packaged `/downloads/bonsai-chrome.zip` directly, and the release workflow publishes the same archive as `bonsai-chrome.zip` on GitHub Releases.

</details>

## License

Licensed under the [Functional Source License, Version 1.1, MIT Future License](./LICENSE.md) (`FSL-1.1-MIT`). Free to use, inspect, and modify. Commercial competing products are prohibited. Converts to MIT two years after each release.

Copyright 2026 0xMashrafe.

X, ChatGPT, Claude, Gemini, Grok, and DeepSeek belong to their makers. Bonsai is independent.
