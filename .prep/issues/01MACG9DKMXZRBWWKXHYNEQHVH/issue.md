---
title: 'Search and surprise: sync inputs with the URL and clean up the debounce timer'
kind: code
parent: 01MABZ04C0MTJ7VEJSDR8CVVS5
tags:
  - svelte
priority: high
---

**Inputs desync from the URL (audit CONFIRMED BUG 4, medium).** The URL is the source of truth for results, but the inputs are local state seeded once: `src/routes/search/+page.svelte:33-36` (`q`, `maxMinutes` from `data.filters`) and `src/routes/surprise/+page.svelte:44-45` (`maxMinutes`). Repro: type "Suppe" on `/search` (URL `?q=Suppe`, 6 results), click the "Suche" nav link (goes to `/search`): the input still shows "Suppe" while the results are unfiltered (11). Browser back/forward shows the same mismatch.
Expected: whenever `data.filters` changes because the URL changed (nav link, back/forward, reset), the inputs show the URL values. Typing still updates the URL after the debounce without the input jumping or losing the cursor.

**Debounce timer outlives the page (audit CONFIRMED BUG 5, medium).** `src/routes/search/+page.svelte:37,48-58` and `src/routes/surprise/+page.svelte:46,58-67` set `timer` without cleanup. Repro: type in the search box and click another nav item within 300ms; the console shows `PAGEERROR filters.inc is not iterable` (the callback reads `data.filters` of the new page), and sometimes the app navigates back to `/search`.
Expected: the pending timer is cleared on destroy (`$effect(() => () => clearTimeout(timer))` or `onDestroy`), and a pending debounce never navigates once the user left the page.

German UI with informal "du"; no emojis. If the debounce/URL logic is extracted into a helper, keep it shared by both pages.

## Open questions
