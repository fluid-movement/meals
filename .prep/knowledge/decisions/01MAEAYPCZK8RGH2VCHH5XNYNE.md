---
type: decision
title: One shared chip class read from bits-ui state attributes
description: '`chip` in `src/lib/components/app/chip.ts` is the one style for RadioGroup items, Toggles, ToggleGroup items and the search tag chip.'
date: "2026-12-22"
issue: 01MACFTT7Z79H87BZB5NSTRG7C
scope:
  - src/lib/components/app/chip.ts
---

The chosen state comes from `aria-checked` (radios and single ToggleGroups), `aria-pressed` (Toggles) and `data-[state=on]`, so callers pass no state classes. It overrides the maia toggle defaults (`h-9`, `text-sm`, `aria-pressed:bg-muted`, `data-[state=on]:bg-muted`) through `cn`/tailwind-merge and sets `h-auto min-h-11 min-w-11`. `search/tag-chip.svelte` keeps its three-state logic and only uses `chip` plus include/exclude colours.
