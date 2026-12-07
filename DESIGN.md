# Bonsai design system

## Mode and point of view

The extension is **Operate**: compact, immediate, and familiar. The launch site is **Persuade**: quieter copy, generous negative space, and the same working studio embedded as the hero. Neither uses decorative gradients, glow-heavy neon, stock dashboards, or generic AI sparkles as a theme.

## Palette

| Token | Value | Purpose |
| --- | --- | --- |
| Background | `#000000` | The page and panel canvas. |
| Obsidian | `#0a0a0c` | Cards, sheets, and the live dock. |
| Well | `#08080a` | Recessed control tracks and inputs. |
| Line | `white / 10%` | Hairlines and segmented-control edges. |
| Keep | `#4ADE80` | Primary action, kept, and safe state. |
| Cut | `#FB7185` | Soft rose for cuts, failures, and the safety pause. |
| Attention | `#FBBF24` | Needs your eye and practice notices. |
| Ink | `#FAFAFA` | Primary text. |
| Muted | `#A1A1AA` | Secondary text. |

Brief compatibility: extension surfaces retain the requested zinc foundation (`#09090b` / `#111114`) through near-equivalent neutral values and 1px white-at-8% hairlines. Semantic emerald/amber/rose badges remain restrained. Tabular numerals are mandatory for budgets, counters, timers, and counts.

## Typography

- **Inter Tight Variable** for interface and display; editorial medium weight, compact tracking, and decisive sentence-case hierarchy.
- **JetBrains Mono Variable** only for handles, profile metrics, timers, activity data, and code. Both fonts are bundled locally.
- Extension scale: 11px metadata, 12px controls/body-small, 13px body, 18px page title, 22–30px hero metrics.
- Site scale: fluid 40–68px hero headline with no isolated italic or gradient words.

## Layout

Extension, minimum useful width 360px (tested through 420px):

```text
┌ bonsai       Local only     Dry run · settings ┐
├ dismissible four-step guided setup            ┤
├ page title                           action   ┤
│ surface-specific content, one main column     │
│ · focused selected account, not card mosaic   │
├ Review                 Queue  Done          ┤
```

The main scroll region owns overflow. Primary queue actions are sticky above navigation. Controls have at least 32px click height in the dense panel and 40px on the site. Mobile site content collapses to one column with the demo kept recognizable rather than shrunk to unreadability.

## Signature visual

A crisp pixel bonsai mark forms the identity across the favicon, extension icons, panel header, and launch site. The site adds a living dither field, magnetic dot grid, an ASCII wake on the word free, and a monumental dithered footer wordmark. No generic glowing orb or floating 3D object.

## Interaction and motion

- 140–220ms state transitions using opacity and small transforms; reduced-motion removes them.
- Selection updates background, edge, and a visible key hint together; ARIA state follows the same value.
- Filters, dialogs, imports, exports, and settings must all work with keyboard and visible focus.
- Onboarding collapses only after dismissal/completion, not on an arbitrary timer.
- Live activity announces via a polite live region; countdown changes are not announced every second.

## Copy

Use direct verbs and concrete consequences: “Copy my list for AI”, “Approve 12 cuts”, “Pause”. Never call a heuristic guaranteed safe. No developer jargon and no em dashes in the interface. Empty states explain the next action. Demo data always carries a visible “Demo” label; a real install never displays invented scans or actions.

## Review choices

The initial all-emerald concept was revised to moss + clay so Bonsai has its own botanical warmth rather than another acid-green developer tool. Identical rounded cards were reserved for repeated account rows only; scan, autopilot, and settings each get task-specific structure.

## Launch-site concept exploration

| Concept | Anchor and signature | Originality / fit / feasibility / portability | Decision |
| --- | --- | --- | --- |
| **A working potting bench** | Bonsai means deliberate pruning; the real side panel sits in a browser pot beside calm gardening copy. Visitors prune the sample garden themselves. | 4 / 5 / 5 / 1 | **Chosen.** The product itself is the signature, and the same idea carries through scan, permissions, history, and footer. |
| A protocol notebook | Local-first operation becomes a field notebook of response captures, limits, and ledger entries; annotations resolve as each check passes. | 3 / 4 / 4 / 2 | Useful for the permissions section, but too close to developer-tool documentation for the hero. |
| A branch diff | Every account becomes a branch; choosing Keep or Cut visibly reroutes a living tree across the page. | 4 / 4 / 3 / 1 | Visually strong, but it risks turning consequential choices into decoration and would compete with the real studio. |

### Chosen concept card

- **Idea:** A quiet potting bench where visitors can prune a real sample following graph before downloading.
- **Metaphor:** Gardening as deliberate maintenance, not hacking or growth-at-any-cost.
- **Signature:** The functional side panel in the hero, using the same code and domain transitions as the extension.
- **Emotion:** Relief and control within three seconds, followed by trust from inspectable evidence.
- **Motion verb:** Settle into place; primary arrows travel in their direction and nav underlines draw. No scroll-jacking or decorative loop.
- **Screenshot:** A large, restrained “A better feed is grown, not scrolled.” beside the working Bonsai browser panel.
- **Idle decision:** The launch page intentionally stays still at rest. The working demo and immediate feedback carry its life; a decorative floating plant would add motion without meaning.

### Composition plan

```text
Header: wordmark             How it works / Permissions / Install / Download
Hero: 5 columns of copy      7 columns containing the working browser-side-panel
Proof: one rule with factual zero-backend / MV3 / 24h values
Workflow: asymmetric three-step narrative, not three interchangeable cards
Permissions: left statement  right generated-manifest inspector
Install: large numbered steps with a real local ZIP fallback
FAQ + footer: two-column reading flow, then one final pruning statement
```

Desktop alignment hangs from columns 1, 5, and 12. At 390px the hero becomes copy then a full-width working demo; proof values wrap into two columns, permission code becomes horizontally scrollable, and primary actions become 44px targets. Section rhythm alternates compact evidence with airy task explanations.

### Genericness test

A generic AI tool would get neon gradients, floating 3D leaves, fake repository stars, three feature cards, and a fake screenshot. All were rejected. The hero renders the actual product, the manifest inspector reads the built artifact, sample activity is labelled, the local download exists only after packaging, and no live repository or adoption metric is claimed.
