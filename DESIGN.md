# Bonsai design system

## Mode and point of view

The extension is **Operate**: compact, immediate, and familiar. The launch site is **Persuade**: quieter copy, generous negative space, and the same working studio embedded as the hero. Neither uses decorative gradients, glow-heavy neon, stock dashboards, or generic AI sparkles as a theme.

## Palette

| Token | Value | Purpose |
| --- | --- | --- |
| Soil | `#090a09` | Main canvas, with a slightly botanical black rather than pure blue-black. |
| Pot | `#111310` | Raised cards and panels. |
| Bark | `#252a24` | Strong borders and selected neutral controls. |
| Moss | `#9fbf9a` | Primary action and healthy state; muted enough for repeated use. |
| Clay | `#d2a179` | Warm brand detail and dry-run/attention states. |
| Ink | `#edf0e9` | Primary text. |
| Sage | `#9ba296` | Secondary text. |
| Rose | `#d88f91` | Cut, failed checks, and circuit-breaker states. |

Brief compatibility: extension surfaces retain the requested zinc foundation (`#09090b` / `#111114`) through near-equivalent neutral values and 1px white-at-8% hairlines. Semantic emerald/amber/rose badges remain restrained. Tabular numerals are mandatory for budgets, counters, timers, and counts.

## Typography

- **Geist Variable** for interface and display; compact tracking and decisive sentence-case hierarchy.
- **Geist Mono Variable** only for handles, profile metrics, timers, activity data, and code.
- Extension scale: 11px metadata, 12px controls/body-small, 13px body, 18px page title, 22–30px hero metrics.
- Site scale: fluid 40–68px hero headline with no isolated italic or gradient words.

## Layout

Extension, minimum useful width 320px:

```text
┌ bonsai       Local only     Dry run · settings ┐
├ dismissible four-step guided setup            ┤
├ page title                           action   ┤
│ surface-specific content, one main column     │
│ · focused selected account, not card mosaic   │
├ Scan                 Curate  Autopilot History┤
```

The main scroll region owns overflow. Primary queue actions are sticky above navigation. Controls have at least 32px click height in the dense panel and 40px on the site. Mobile site content collapses to one column with the demo kept recognizable rather than shrunk to unreadability.

## Signature visual

A hand-drawn bonsai/branch mark and an accessible SVG feed-health ring form the identity. The ring shows real counts and pruning progress. On the launch site, faint branch paths quietly connect the three workflow stages. No generic glowing orb or floating 3D object.

## Interaction and motion

- 140–220ms state transitions using opacity and small transforms; reduced-motion removes them.
- Selection updates background, edge, and a visible key hint together; ARIA state follows the same value.
- Filters, dialogs, imports, exports, and settings must all work with keyboard and visible focus.
- Onboarding collapses only after dismissal/completion, not on an arbitrary timer.
- Live activity announces via a polite live region; countdown changes are not announced every second.

## Copy

Use direct verbs and concrete consequences: “Copy prompt + 50 profiles”, “Queue 12 approved cuts”, “Pause queue”. Never call a heuristic guaranteed safe. Empty states explain the next action. Demo data always carries a visible “Demo” label; a real install never displays invented scans or actions.

## Review choices

The initial all-emerald concept was revised to moss + clay so Bonsai has its own botanical warmth rather than another acid-green developer tool. Identical rounded cards were reserved for repeated account rows only; scan, autopilot, and settings each get task-specific structure.
