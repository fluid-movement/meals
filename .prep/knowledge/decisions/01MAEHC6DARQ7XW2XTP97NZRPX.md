---
type: decision
title: '`/` redirects with 307 and login still targets `/`'
description: Login without `redirectTo` goes to `/`, which redirects to `/plan`, so `safeReturnTo` is unchanged.
date: "2026-12-22"
issue: 01MACFTTVEK8NREWNKBWVCKG20
scope:
  - src/routes/+page.server.ts
---

The sidebar brand link now points to `/plan` directly, because `/` is not a cached page.
