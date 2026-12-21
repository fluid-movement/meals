---
type: finding
title: VERIFIED SAFE
description: '- No module-level request state on the server: `let db`/`auth` in src/lib/server/app.ts are singletons, and `device = $state(...)` in src/lib/client-today.svelte.ts is never written on the server (only `onMount` calls `refreshDeviceToday`).'
date: "2026-12-21"
issue: 01MACF4H3V5G146HCSZTHZZY3N
---

- Keyed `{#each}` blocks are present everywhere items can reorder; the one unkeyed `{#each urls, i}` in meal-fields.svelte:195 is index-bound by design.
- `fromAction(enhance, ...)` callbacks all call `update()`; no action skips the reload. Logout clears data caches on the SW and via `Clear-Site-Data` (checked: `data-*` cache gone after logout, `/meals` redirects to `/login?redirectTo=`).
- Login redirect and cookie handling work; no console errors on the 15 routes I crawled apart from the expected 404 resource log on error pages and the Vite dev-only aborted dependency optimisation messages.
- Effects: only `assign-sheet.svelte:61` (resets date/slot/cook when `open`, `today`, or the initial props change: `today` refreshing on focus could reset the selection while open, minor), `meal-picker-sheet.svelte:39`, `tag-picker.svelte:36` and `item-sheet.svelte:34` (Bug 3) set state. The listeners in src/lib/sw/client.ts and +layout.svelte are cleaned up by `onMount` returning `watchFocus`'s cleanup.
