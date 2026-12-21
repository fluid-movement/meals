---
type: decision
title: Collapsed phone day and the lg grid
description: 'The rule is a pure function, `collapsedDay(filled, extrasOn)`: - Slots with items are shown.'
date: "2026-12-21"
issue: 01MABZ25TX0VEKT8SY00NWPKYA
scope:
  - src/lib/plan-view.ts
  - src/lib/components/plan/day-card.svelte
  - src/lib/components/plan/plan-board.svelte
---

- The add row offers empty lunch and dinner.
- Empty breakfast and snack appear only after the per-day "＋ Frühstück & Snack" toggle (client state, not persisted).

Desktop is picked with `MediaQuery('min-width: 64rem')`, Tailwind's lg; it is false during SSR so the phone layout comes first. From lg the board shows all four slots in a 7-column grid. Because the logic is a pure function it is tested in the server project, so no client component test was needed.
