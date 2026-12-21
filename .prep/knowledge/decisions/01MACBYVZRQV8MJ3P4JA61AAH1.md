---
type: decision
title: Prefill only fills empty fields
description: Name, image, prep, cook and servings are now bound local state in `MealFields`.
date: "2026-12-21"
issue: 01MABZ25ACNAYZ5D69CQV65GP9
scope:
  - src/lib/components/meals/meal-fields.svelte
---

Prefill never overwrites what the user typed. It runs on URL input `change` (blur), on `paste`, after the clipboard button, and on mount when the page opens with `?url=` (share target) and an empty name. Each URL is fetched at most once in a row. Behaviour is opt-in through the `prefill` prop, so the edit page is unchanged.
