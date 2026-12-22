---
type: decision
title: Single ToggleGroups ignore `""` through function bindings
description: '- **Assign-sheet date chips:** `bind:value={() => date, (next) => { if (next) date = next; }}`.'
date: "2026-12-22"
issue: 01MACFTT7Z79H87BZB5NSTRG7C
scope:
  - src/lib/components/assign-sheet.svelte
  - src/routes/search/+page.svelte
  - src/routes/surprise/+page.svelte
---

Tapping the chosen day keeps the date Input filled and submit enabled.
- **Search and surprise effort filters:** `bind:value={() => effortValue, (v) => { if (v) apply(...) }}` with `"any"|"1"|"2"|"3"`.

A one-way `value=` prop would not work here: the shadcn wrapper's `$bindable` would keep the `""` locally. The liked filters are `Toggle`s with `pressed` and `onPressedChange`. No Toggle or ToggleGroup has a `name`.
