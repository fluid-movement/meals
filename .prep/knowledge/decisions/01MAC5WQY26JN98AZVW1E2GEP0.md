---
type: decision
title: 'Filters apply via `goto(..., { replace: true, reset: false })`'
description: Tag, effort and liked changes apply at once.
date: "2026-12-21"
issue: 01MABZ2523GMZZG4XS02GHYJV0
scope:
  - src/routes/search/+page.svelte
---

Text and minutes are debounced by 300 ms, and Enter applies them immediately. The URL is the source of truth.
