---
type: finding
title: Playwright 1.66 `context.setOffline(true)` reaches the worker's own fetch()
description: In the offline e2e, unvisited `/tags` gets the worker's German offline page and cached pages render from the cache.
date: "2026-12-21"
issue: 01MACG9D04V2JTPGGG3CYZBDMA
---

No `context.route` workaround was needed.
