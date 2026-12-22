---
type: decision
title: Filter controls show the requested filters, in one helper for both pages
description: '`urlFilters(path, loaded, { onchange })` returns `current`, `inputs`, `change(edit)` and `reset`.'
date: "2026-12-22"
issue: 01MAERJX4QDPBRD4Q3HMX606Y0
scope:
  - src/lib/url-filters.svelte.ts
  - src/routes/search/+page.svelte
  - src/routes/surprise/+page.svelte
---

`current` is the filters of the running navigation, or the loaded `data.filters` once no navigation runs, so the server's version (without unknown tags) shows after the reply. `change` takes a function of the latest requested filters; passing filters built from `data.filters` would bring the lost taps back. Results, counts and the "library is empty" state on `/surprise` keep using `data`; with the requested filters the empty state would flash after a reset from zero hits.
