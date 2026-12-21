---
type: decision
title: Cache keys drop only `x-sveltekit-invalidated`, and data fetches use the normalized URL
description: Keys also drop the hash and sort the query; they keep `?week=` and `x-sveltekit-trailing-slash`.
date: "2026-12-21"
issue: 01MABZ27HHYECMEGK0TERYTG4H
scope:
  - src/lib/sw/rules.ts
  - src/service-worker/index.ts
---

Data requests and background revalidations fetch the normalized key, so cached data always holds every node and never a "skip". A page navigation without a cached copy fetches its own request so redirects stay manual. If that returns an opaque redirect, the worker revalidates the key in the background so a move to `/login` still clears the caches.
