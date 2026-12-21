---
type: decision
title: 'Service worker: network-first for data and pages; the cache is only an offline fallback'
description: 'Supersedes the stale-while-revalidate cache strategy of the original PWA decision: online, data (__data.json) and pages are always fresh (data requests fall back to the cache only on a network error; page loads are network-first with a ~3 s timeout), the cache is cleared on logout, a German banner shows when content comes from the cache. See the service worker freshness issue and the freshness-contract decision.'
date: "2026-12-21"
scope:
  - '**'
supersedes:
  - 01MABZ01QJG7049MAJFMRTYZFQ
---


