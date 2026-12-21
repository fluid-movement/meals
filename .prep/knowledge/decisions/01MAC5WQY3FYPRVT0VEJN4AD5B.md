---
type: decision
title: Card actions post to the search page with the current query string preserved
description: Actions are `?<current query>&/toggleLike`, `/request` and `/plan`, the same pattern as the meals page, so the filters survive the invalidate.
date: "2026-12-21"
issue: 01MABZ2523GMZZG4XS02GHYJV0
scope:
  - src/routes/search/+page.svelte
---

The assign sheet reuses `planActions.plan`, with `meal_id` as a hidden field.
