---
type: finding
title: 'CONFIRMED BUG 5 (medium): debounce timer outlives the page and throws'
description: 'Where: src/routes/search/+page.svelte:37,48-58 and src/routes/surprise/+page.svelte:46,58-67.'
date: "2026-12-21"
issue: 01MACF4H3V5G146HCSZTHZZY3N
---

There is no `onDestroy`/effect cleanup for `timer`.
Repro: type in the search box and click another nav item within 300ms. Console: `PAGEERROR filters.inc is not iterable` (the timer reads `data.filters` of the new page). In a bad case it navigates back to /search instead.
Fix: `$effect(() => () => clearTimeout(timer))`.
