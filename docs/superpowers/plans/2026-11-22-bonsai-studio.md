# Bonsai Studio Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship a tested, installable Bonsai MV3 extension and an interactive static launch site with a local-first, safety-gated X curation workflow.

**Architecture:** Pure domain logic is isolated from browser integrations and proven with Vitest. WXT supplies a MAIN-world observer, isolated content bridge, alarm-driven background, and React side panel; the launch site reuses the side panel with an explicitly labelled demo adapter.

**Tech Stack:** Node 22+, WXT 0.21.5, React 19.3.1, TypeScript 5.9.3, Tailwind 4.3.5 via Vite, Vitest 5.1.1, Playwright.

**Spec:** `docs/superpowers/specs/2026-11-22-bonsai-design.md`

## Global Constraints

- Production manifest permissions: `storage`, `alarms`, `tabs`, `sidePanel`; only `https://x.com/*` is mandatory.
- Dry Run defaults to true. Live Mode additionally requires a completed dry run and one-time acknowledgement.
- No backend, telemetry, analytics, hardcoded handles, extra X network calls, or real-install demo records.
- Queue only non-mutual, non-whitelisted accounts whose verdict is exactly `cut`; re-check at execution.
- MAIN observer wraps but never replaces X network behavior and never emits its own request.

## Review Focus

- Malformed/hostile AI JSON and unknown handles: apply only valid known-account verdicts; unknown handles are reported, never created.
- Partial GraphQL records and DOM-only rows: merge available evidence without erasing richer data or user decisions.
- Browser restart/midnight/locked queue: durable timestamps and local-day budget reset must not bypass active hours or lockout.
- Whitelist/mutual changes after queueing: execution preflight must protect them even if the UI queue is stale.
- Modal/timing interaction: Live Mode toggle, selected account, and keyboard shortcuts must remain synchronized after changes settle.

### Task 1: Domain contracts and pure safety logic

**Files:**
- Create: `lib/types.ts`, `lib/sniffer-parser.ts`, `lib/json-extractor.ts`, `lib/ai-prompts.ts`, `lib/scheduler.ts`, `lib/circuit-breaker.ts`
- Test: `tests/sniffer-parser.test.ts`, `tests/json-extractor.test.ts`, `tests/ai-prompts.test.ts`, `tests/scheduler.test.ts`, `tests/circuit-breaker.test.ts`

**Interfaces:**
- Produces: `AppState`, `Account`, `CapturedAccount`, `Verdict`, `Settings`, `AutopilotState`, `HistoryEntry`; `parseGraphQLUsers(payload: unknown): CapturedAccount[]`; `buildCurationPrompt(accounts: Account[], preset: TastePreset, customRules?: string): string`; `extractAIVerdicts(text: string): VerdictImport`; `computeNextAction(input: ScheduleInput): ScheduleDecision`; `reduceCircuitBreaker(state, event, now): CircuitState`.

- [ ] Write named behavior tests for nested user results, malformed payloads, duplicate handles, markdown-fenced/wrapped JSON, unknown handles, prompt data limits, active hours/overnight windows, deterministic seeded jitter, cap waits, and two-failure/toast lockouts.
- [ ] Run `npm test -- <five test paths>` and confirm failure because modules do not exist.
- [ ] Implement the exact exported interfaces with pure TypeScript and no extension APIs in these modules.
- [ ] Run focused tests, then `npm test`; expect all green with no warnings.

### Task 2: Persistent state and protection invariants

**Files:**
- Create: `lib/storage.ts`, `lib/backup.ts`
- Test: `tests/storage.test.ts`, `tests/backup.test.ts`

**Interfaces:**
- Consumes Task 1 types.
- Produces: `DEFAULT_STATE`; `readState()`, `writeState(state)`, `updateState(mutator)`; `mergeAccounts(existing, incoming)`; `queueApprovedCuts(state)`; `createBackup(state)`, `parseBackup(text)`, `historyToCsv(history)`.

- [ ] Write failing tests for defaults, merge preservation, no duplicate queue entries, stale queue filtering, CSV escaping, and strict versioned import round trips with optional API-key exclusion.
- [ ] Run these tests and confirm missing-module failure.
- [ ] Implement WXT local storage access and pure transforms; keep all data under `local:bonsai-state-v1`.
- [ ] Run focused and full tests; expect all green.

### Task 3: Scanner, bridge, and durable autopilot

**Files:**
- Create: `lib/messages.ts`, `lib/selectors.ts`, `lib/autopilot.ts`, `entrypoints/x-sniffer.content.ts`, `entrypoints/x-bridge.content.ts`, `entrypoints/background.ts`
- Test: `tests/autopilot.test.ts`, `tests/selectors.test.ts`, `tests/manifest.test.ts`

**Interfaces:**
- Consumes Tasks 1–2 state and queue rules.
- Produces: typed `ExtensionMessage`/`ExtensionResponse`; scan start/stop/status, account ingestion, approved queue, next-alarm, managed-tab execution, pause/lock, and history behavior.

- [ ] Write failing tests for execution preflight, dry-run without clicks, successful live confirmation verification, missing unfollow/confirmation elements, toast lockout, and post-restart rescheduling decisions.
- [ ] Run the tests and confirm missing-module failure.
- [ ] Implement parsers/hooks using only WXT-documented `defineContentScript({world:'MAIN', runAt:'document_start'})` and isolated bridge messaging; no direct extension API in MAIN.
- [ ] Implement background message handling, tab setup, durable alarms, action recording, and explicit safety failure paths.
- [ ] Run full tests and production build; inspect `.output/chrome-mv3/manifest.json` for exactly the required permissions and both worlds.

### Task 4: Studio side panel and AI paths

**Files:**
- Create: `entrypoints/sidepanel/index.html`, `main.tsx`, `App.tsx`, `styles.css`, `components/*`, `lib/demo-data.ts`, `lib/byok.ts`, `components/ui/*`
- Test: `tests/studio.test.tsx`, `tests/byok.test.ts`

**Interfaces:**
- Consumes real storage/messages and a `StudioDataSource` demo implementation with the same observable operations.
- Produces four complete views, onboarding, triage shortcuts, filter/search/bulk actions, prompt copy/import, BYOK settings/batches, Live Mode gate, history search/filter, import/export.

- [ ] Write failing DOM tests for the real install empty state, demo label, filtering, account triage, queue exclusion, paste import summary, and Live Mode cannot bypass its gate.
- [ ] Run tests and confirm missing-component failure.
- [ ] Implement the token system in `DESIGN.md` with Tailwind 4 `@theme`, responsive/keyboard-accessible controls, and no unlabelled fake data.
- [ ] Run focused and full UI tests, then typecheck/build; expect zero TypeScript/Tailwind errors.

### Task 5: Launch site and installable demo

**Files:**
- Create: `web/index.html`, `web/vite.config.ts`, `web/src/*`, `web/public/downloads/.gitkeep`, `scripts/package-web.mjs`
- Test: `tests/site.test.tsx`, `e2e/studio.spec.ts`, `playwright.config.ts`

**Interfaces:**
- Consumes Task 4 demo studio and built extension ZIP.
- Produces a responsive single-page site with interactive hero, feature explanation, generated-permission inspector, 30-second install guide, release lookup with local ZIP fallback, FAQ, and accurate safety copy.

- [ ] Write failing component tests for the permission explanations and local fallback when no GitHub repository is configured.
- [ ] Build the site and confirm failure before its entrypoint exists.
- [ ] Implement polished responsive site and real download/copy actions; no invented stars, release version, live counters, or repository URL.
- [ ] Run site tests/build and browser interactions at 1440px, 390px, and narrow-side-panel widths; capture screenshots and check horizontal overflow.

### Task 6: Release hardening and handoff

**Files:**
- Create: `.github/workflows/release.yml`, `LICENSE`, `public/icon/*`, `public/bonsai-mark.svg`, `tests/manifest.test.ts`
- Modify: `README.md` and any code with verified defects.

- [ ] Write manifest checks for required/optional permissions, side panel path, content script timing/worlds, and absence of broad required origins.
- [ ] Generate original 16/32/48/128 PNG icons plus the SVG bonsai mark.
- [ ] Run `npm run check`, `npm run test:e2e`, and `npm run package`; expect all success and a real `bonsai-chrome.zip` copied into the web download folder and final site build.
- [ ] Perform an independent read-only review of the complete diff; fix Critical/Important findings with reproducing tests, then rerun every gate.
- [ ] Report verified results and explicitly state that logged-in X dry-run/schema verification remains an on-account task if real X access was unavailable.
