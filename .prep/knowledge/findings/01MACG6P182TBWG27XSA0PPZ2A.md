---
type: finding
title: 'CONFIRMED BUG 4 (medium): search and surprise inputs desync from the URL'
description: 'Where: src/routes/search/+page.svelte:33-36 (`q`, `maxMinutes` seeded once from `data.filters`), src/routes/surprise/+page.svelte:44-45 (`maxMinutes`).'
date: "2026-12-21"
issue: 01MACF4H3V5G146HCSZTHZZY3N
---

The URL is the source of truth for results, but the inputs are local state. Repro: type "Suppe" in /search (URL `?q=Suppe`, 6 results), click the "Suche" nav link (goes to `/search`). The input still shows "Suppe" while the results are unfiltered (11). The same happens with browser back/forward and the reset flow on a different entry point.
Fix direction: derive from `data.filters` when the URL changes, or `$effect`-sync, or `{#key page.url.search}`.
