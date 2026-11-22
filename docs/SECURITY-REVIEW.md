# Bonsai security review

## Scope and evidence

Reviewed the production extension’s untrusted-input and destructive-action boundaries: MAIN-world response capture, isolated page bridge, background state transitions, backup import/export, AI provider calls, managed-tab actions, and packaged permissions. Also reviewed the launch site’s download and generated-manifest paths.

Independent subagent review attempts were stopped after repeated provider response timeouts. The final review was completed inline in the working session. Findings were converted into regression tests before fixes.

## Findings resolved

| Area | Risk | Resolution |
| --- | --- | --- |
| Profile targeting | A page-wide selector could click another account’s Following button. | Actions are scoped to `primaryColumn`; managed-tab messages carry the exact handle, selectors require the matching accessible label, and the managed URL must match that handle after navigation. |
| Control state | Hidden or disabled buttons could pass preflight or count as confirmation. | Unfollow, confirmation, and Follow controls must be visible; action buttons must also be enabled. |
| Restore authorization | A crafted backup could carry `dryRun: false`, historical Dry Run state, and acknowledgement into a new install. | Restore forces Dry Run on, clears Live acknowledgement and historical onboarding proof, re-derives the queue from protections, and pauses it. |
| Provider origins | Direct scoring called its helper before validating an endpoint supplied by state. | `scoreWithByok` validates the provider origin before any fetch. The permission request remains a separate user gesture. |
| Content startup | A tab can be complete before its action bridge is listening. | Only the specific pre-action “no receiving end” error gets bounded retries. Response failures are never retried, avoiding duplicate clicks. |
| Scan startup | A missing bridge could leave a false perpetual `scanning` state. | Startup failure records `status: error`, clears the tab ID, and exposes the reason in Scan. |
| Import resource use | Very large JSON files could be parsed before any validation. | Imports over 5 MB are rejected before parsing; existing shape, enum, count, time, and handle validation remains enforced. |
| Export injection | Profile text could become a spreadsheet formula. | CSV cells beginning with `=`, `+`, `-`, or `@` are apostrophe-prefixed. |
| Background races | Near-simultaneous responses could overwrite each other’s accounts or actions. | Background mutations and alarm execution are serialized. Managed-tab IDs are preserved through action writes. |

## Trust boundaries checked

- **X page → isolated bridge:** source/origin checks and runtime capture sanitization; no extension API in the MAIN observer.
- **AI response → verdicts:** tolerant parsing, known-handle allowlist, enum validation, bounded reasons, and no automatic queueing.
- **Backup → local state:** versioned schema, size cap, runtime validation, queue sanitization, and fresh Live prerequisites.
- **Settings → scheduler:** execution changes pause the queue and clear its next timestamp; Live start independently requires Dry Run plus acknowledgement.
- **Provider → network:** explicit origin allowlist, optional host permissions, no Bonsai proxy, `credentials: omit`, and keys excluded from backups by default.
- **Dependencies/secrets:** `npm audit` and `npm audit --omit=dev` both reported zero vulnerabilities. Tracked-file secret scan found no private keys or common provider-token patterns.

## Verified results

- 67 Vitest unit/component tests across 18 files.
- 7 Playwright browser tests, including mobile overflow, Live gating, header settings, and axe serious/critical checks.
- TypeScript and both production builds.
- Real unpacked MV3 smoke on a forced-localhost HTTPS fixture: fetch + XHR + DOM capture, no extra GraphQL calls, two Dry Runs on one reused managed tab, zero clicks, zero page errors.
- Production manifest: only `storage`, `alarms`, `tabs`, `sidePanel`, and `https://x.com/*` required; provider hosts optional.
- ZIP integrity, matching SHA-256 copies, and an actual HTTP 200 download check.

## Remaining live checks

Current X GraphQL schemas, logged-in DOM variants, login redirects, and provider-specific network behavior can only be confirmed on the owner’s account and chosen provider. Fixture tests prove extension mechanics, not production compatibility. Live unfollows were not performed. Do one on-account Dry Run and selector review before considering Live Mode.

Visual analysis services were unavailable during review, so no independent visual score is claimed. Browser screenshots, mobile overflow tests, and accessibility checks remain available as mechanical evidence.
