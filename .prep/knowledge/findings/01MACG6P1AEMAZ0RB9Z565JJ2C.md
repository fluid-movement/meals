---
type: finding
title: 'LIKELY BUG 7: `{#key values}` drops unsaved edits whenever page data reloads'
description: 'Where: src/routes/meals/new/+page.svelte:20,43-62 and src/routes/meals/[id]/edit/+page.svelte:19-20,45-49.'
date: "2026-12-21"
issue: 01MACF4H3V5G146HCSZTHZZY3N
---

`values = form?.values ?? data.values`, and `data.values` is a new object on every load. Any `invalidateAll` while the form is open re-keys and rebuilds MealFields and TagPicker from server data, so typed text, chosen tags and pasted URLs are lost. Today it is latent: neither page is on the SW allowlist, so no focus reload fires there. It would fire as soon as someone adds an `invalidateAll` or an `invalidate` to the page, or allowlists it. Not reproduced.
