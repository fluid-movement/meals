---
type: decision
title: Posted chip values are RadioGroups with `name` and `aria-labelledby`
description: '- **Cook** (`cook_user_id`): "Niemand" is the item with value `''''`, so the hidden input posts `cook_user_id=`.'
date: "2026-12-22"
issue: 01MACFTT7Z79H87BZB5NSTRG7C
scope:
  - src/lib/components/plan/cook-choice.svelte
  - src/lib/components/assign-sheet.svelte
  - src/lib/components/meals/meal-fields.svelte
  - src/routes/settings/data/+page.svelte
---

bits-ui compares item and root values directly, so `''` counts as checked.
- **Slot** (`slot`).
- **Effort** (`effort`): now local state `effort`, seeded from `values.effort`; `EffortIndicator` is kept.
- **Import mode** (`mode`): `value={mode}` with `onValueChange={(v) => { mode = v; onMode(); }}` and no `bind:value`.

Each root's `aria-labelledby` points at its legend; the legend ids come from `$props.id()`.
