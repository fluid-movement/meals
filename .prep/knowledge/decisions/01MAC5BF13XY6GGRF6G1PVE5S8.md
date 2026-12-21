---
type: decision
title: Picker loads all non-archived meals and filters on the client
description: '`listPickerMeals` (which uses `listMeals`, so non-archived only) is sent with the page data.'
date: "2026-12-21"
issue: 01MABZ25TX0VEKT8SY00NWPKYA
scope:
  - src/routes/plan/**
  - src/lib/components/plan/meal-picker-sheet.svelte
---

The sheet filters with `normalizeName`, so search is instant and works offline for a two-person library. The quick-create row is hidden when an active meal already has exactly the typed name. The `top` snippet prop is where the requests issue inserts its Wünsche section; it receives `{ date, slot, close }`.
