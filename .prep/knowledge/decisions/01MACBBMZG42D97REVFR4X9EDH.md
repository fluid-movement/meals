---
type: decision
title: Logout response
description: '`/logout` returns `logoutResponse()`, a 303 to `/login` with Clear-Site-Data, instead of a thrown redirect, so the header surely reaches the browser.'
date: "2026-12-21"
issue: 01MABZ27HHYECMEGK0TERYTG4H
scope:
  - src/lib/server/logout.ts
  - src/routes/logout/+server.ts
  - src/lib/components/app/more-menu.svelte
---

Better Auth's cookie clearing still applies. The "Abmelden" menu item posts `clear-data-caches` to the worker controller before it submits the form.
