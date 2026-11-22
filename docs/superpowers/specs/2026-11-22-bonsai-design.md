# Bonsai Studio Design

## Intent and goals

Build Bonsai, a production-quality source-available Chrome/Brave MV3 extension for local-first X following-list curation. It passively observes X's own Following/UserByScreenName responses, falls back to visible DOM cells, assists human triage with free copy/paste AI or optional BYOK, and executes only approved cuts with conservative pacing, durable state, verification, and an auditable safety halt. A companion static site demonstrates the actual studio and offers the locally built ZIP without requiring Git or npm.

## Constraints

- WXT `0.21.5`, `@wxt-dev/module-react` `1.2.2`, React `19.3.1`, TypeScript `5.9.3`, Tailwind `4.3.5` via `@tailwindcss/vite`, Vitest `5.1.1`, lucide-react.
- Matte zinc/botanical dark UI per `DESIGN.md`; no fake activity in a real install and no unlabelled demo claims.
- Required permissions only: `storage`, `alarms`, `tabs`, `sidePanel`, `https://x.com/*`. Provider origins are optional and requested only for BYOK.
- Dry Run on first install; Live Mode requires acknowledgement plus a completed dry run. Mutuals, whitelisted, Keep, Unscored, and Unsure accounts never queue as cuts.
- Zero backend/analytics/telemetry. Provider payloads contain only the selected batch's public profile fields. Keys stay in local storage.
- X DOM/private GraphQL stability cannot be guaranteed; selectors and parsers must fail safely.

## Approaches

1. **Chosen: native WXT dual-world extension plus shared React demo.** Use WXT's documented MAIN-world content script and isolated bridge, background alarms, a sidepanel entrypoint, and a site that renders the same components with demo state. Trade-off: X remains a moving integration target; the benefit is a real installable product rather than a visual mock.
2. Isolated-world injection via `injectScript`: more portable, but violates the strict Chrome MV3 MAIN-world architecture and adds web-accessible script plumbing. Not chosen.
3. Website-first simulation: fastest to look polished, but does not deliver passive capture, durable scheduler, or a real extension. Not chosen.

## Architecture

- `lib/types.ts`: one shared domain contract for captured accounts, verdicts, settings, queue, activity, history, and onboarding.
- `lib/sniffer-parser.ts`: recursive, deduplicating user-result extraction; schema-tolerant and independent of GraphQL operation names beyond entrypoint routing.
- `lib/json-extractor.ts` + `lib/ai-prompts.ts`: compact profile serialization and strictly validated tolerant AI verdict import.
- `lib/scheduler.ts` + `lib/circuit-breaker.ts`: deterministic, injectable-random timing decisions and lockout transitions.
- `lib/storage.ts`: schema defaults, revisions, account merge that preserves user decisions, whitelist/queue invariants, import validation.
- `entrypoints/x-sniffer.content.ts`: MAIN-world fetch/XHR wrapper that clones only relevant responses already in flight; never calls fetch itself.
- `entrypoints/x-bridge.content.ts`: message validation, DOM fallback, randomized scan scrolling, and guarded live/dry-run actions.
- `entrypoints/background.ts`: message router, scan state, managed tab, durable alarm schedule, daily/hourly budgets, circuit breaker, and history.
- `entrypoints/sidepanel/`: four-tab React studio, shared UI primitives, modals, settings, and demo adapter.
- `web/`: static React launch page with the real studio in demo mode, permissions inspector, guide, FAQ, and configurable latest-release lookup/local ZIP fallback.

## Significant builder calls

- One top-level `AppState` is stored under `local:bonsai-state-v1`; changes carry a monotonically increasing `revision` for cross-surface updates.
- The background owns all writes that affect scanning/autopilot; sidepanel triage writes use the storage helper. Storage events refresh UI state.
- A managed background tab is used only when autopilot processes the queue. Scan always uses the user's current Following tab.
- Completed/history records remain after queue removal so Re-follow links retain the bio and decision snapshot.
- Sample data is injected only by an explicit demo adapter/query parameter, never from the extension's default storage.

## What remains unverified until on-account QA

X's current private GraphQL response shapes, exact DOM selectors, login/rate-limit behavior, and a real dry-run on the owner's logged-in account. Fixtures and browser tests prove the implementation logic, not X's production compatibility. This limitation must ship visibly in documentation and must not block the offline demo.

Source references: https://wxt.dev/guide/essentials/entrypoints.html#content-scripts, https://wxt.dev/guide/essentials/entrypoints.html#side-panel, https://developer.chrome.com/docs/extensions/reference/api/sidePanel, https://developer.chrome.com/docs/extensions/reference/api/alarms, https://tailwindcss.com/docs/installation/using-vite
