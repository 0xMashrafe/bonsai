# Bonsai security review

## Scope and evidence

Reviewed the production extension's untrusted-input and destructive-action boundaries: MAIN-world response capture, isolated page bridge, background state transitions, backup import/export, AI provider calls, managed-tab actions, and packaged permissions. Also reviewed the launch site's download and generated-manifest paths.

Findings were converted into regression tests before fixes.

## Safety guarantees preserved

- **Exact-profile targeting:** actions are scoped to `primaryColumn`; managed-tab messages carry the exact handle, selectors require the matching accessible label, and the managed URL must match that handle after navigation.
- **Visibility and redirect checks:** unfollow, confirmation, and follow controls must be visible; action buttons must also be enabled. A managed tab that leaves the intended profile is never clicked.
- **Bounded startup retry:** only the specific pre-action "no receiving end" error gets retries. Response failures are never retried, which prevents duplicate clicks.
- **Provider-origin enforcement:** direct scoring validates the provider origin before any fetch. Optional host permission remains a separate user gesture.
- **Zero extra X requests:** the scanner observes responses X already loaded. The extension makes no additional GraphQL request.
- **No extension backend:** the extension never pings a Bonsai server, sends download beacons, or reports errors automatically. Optional AI provider calls go straight to the provider. The static site has an optional anonymous download counter and a user-initiated, previewed report endpoint; neither is called by the extension in the background.
- **24-hour circuit breaker:** toast errors lock immediately; two failed post-click verifications lock for 24 hours.
- **Restore authorization:** importing a backup forces Practice mode, clears first-trim consent, clears practice proof, rebuilds the queue from protections, and pauses it.

## Findings resolved

| Area | Risk | Resolution |
| --- | --- | --- |
| Profile targeting | A page-wide selector could click another account's Following button. | Exact handle plus primary-column scoping and post-navigation URL verification. |
| Control state | Hidden or disabled buttons could pass preflight. | Visible and enabled checks; confirmation must be actionable. |
| Restore authorization | A crafted backup could carry Live state and consent into a new install. | Restore forces `simulationMode: true`, `trimConsentAccepted: false`, and a paused queue. |
| First live trim | A new install could start real unfollows without understanding the consequences. | New installs are Live by default but blocked behind the three-note consent sheet. Consent is stored in `chrome.storage.local`. |
| Provider origins | Direct scoring could call an endpoint supplied by state. | Origin allowlist checked before fetch; custom origins rejected. |
| Content startup | A tab can be complete before its bridge is listening. | Only the pre-action "no receiving end" error retries. |
| Scan startup | A missing bridge could leave a false perpetual `scanning` state. | Startup failure records `status: error`, clears the tab ID, and exposes the reason. |
| Import resource use | Large files could be parsed before validation. | Imports over 5 MB are rejected before parsing; shape, enum, count, time, and handle validation remains. |
| Export injection | Profile text could become a spreadsheet formula. | CSV cells beginning with `=`, `+`, `-`, or `@` are apostrophe-prefixed. |
| Background races | Near-simultaneous responses could overwrite each other. | Background mutations and alarm execution are serialized. |
| Account identity | Case variants and repeated scans could duplicate accounts or resurrect old ones. | Accounts are keyed by lowercase handle with one explicit inbox state. A rescan only adds new non-mutuals to Review. |
| Bio and count gaps | Current X schemas move bio, counts, and follows-you into different objects. | Parser reads both legacy and current shapes; the DOM bio survives when GraphQL omits it. |

## Trust boundaries checked

- **X page to isolated bridge:** source/origin checks and runtime capture sanitization; no extension API in the MAIN observer.
- **AI response to verdicts:** tolerant parsing, known-handle allowlist, enum validation, bounded reasons, and no automatic queueing. Plain one-line replies and JSON are both accepted.
- **Backup to local state:** versioned schema, size cap, runtime validation, queue sanitization, and fresh Live prerequisites.
- **Settings to queue:** execution changes pause the queue and clear its next timestamp. The first real trim independently requires consent.
- **Provider to network:** explicit origin allowlist, optional host permissions, no Bonsai proxy, `credentials: omit`, and keys excluded from backups by default.
- **Dependencies and secrets:** `npm audit` reports zero vulnerabilities. Tracked-file secret scan found no private keys or common provider-token patterns.

## Verified results

- 117 Vitest unit and component tests across 25 files, on `vmThreads` with `maxWorkers: 2`.
- 10 Playwright browser tests, including desktop and 390px overflow, first-trim consent, practice mode, scan stop order, brand mark geometry, Lenis anchors and reduced motion, zero third-party runtime requests, and axe serious/critical checks.
- TypeScript and both production builds.
- Real unpacked MV3 smoke on a forced-localhost HTTPS fixture: fetch plus XHR plus DOM capture, no extra GraphQL calls, two practice runs on one reused managed tab, zero clicks, zero page errors.
- Production manifest: only `storage`, `alarms`, `tabs`, `sidePanel`, and `https://x.com/*` required; provider hosts optional.
- Fonts bundled locally. The site and extension make no Google Fonts request.
- ZIP integrity and an actual local HTTP download check.

## Remaining live checks

Current X GraphQL schemas, logged-in DOM variants, login redirects, and provider-specific network behavior can only be confirmed on the owner's account and chosen provider. Fixture tests prove extension mechanics, not production compatibility. Live unfollows were not performed. Do one on-account practice run and selector review before considering Live Mode.

Visual analysis services were unavailable during parts of review, so no independent visual score is claimed. Browser screenshots, mobile overflow tests, and accessibility checks remain available as mechanical evidence.
