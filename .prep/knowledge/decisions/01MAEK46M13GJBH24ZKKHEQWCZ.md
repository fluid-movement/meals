---
type: decision
title: 'Service worker: server errors (5xx) fall back to the cache like a network error'
description: 'Data and pages stay network-first and always fresh while the server is healthy (page loads with a ~3 s timeout, data requests without one); logout clears the caches. New: a 5xx answer, or a 200 __data.json reply with an error node of status 500 or higher, is treated like a network error: the cached copy is shown with the stale banner, and a failed focus revalidation leaves the open page untouched. Without a cached copy, page loads answered 502/503/504 get the worker''s German offline page; other answers pass through. 4xx is not a failure. This extends ''only on a network error'' in the freshness contract 01MAD1GHA8JZDGFN79WD01PM5S; the rest of that decision stands. Reason: a redeploy or short database outage replaced an open plan with an error page although a cached copy existed. Orchestrator decision, 2026-12-22.'
date: "2026-12-22"
issue: 01MAEK3D51Y4V0WK4FBMNTC7WH
scope:
  - src/service-worker/**
  - src/lib/sw/**
supersedes:
  - 01MAD1J9BNSRBED473JX4VC0AJ
---


