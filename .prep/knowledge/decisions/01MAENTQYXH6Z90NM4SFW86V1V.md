---
type: decision
title: pageKey is the one name for a page in messages and in the banner state
description: '`pageKey(url)` is the cache key without the `/__data.json` suffix.'
date: "2026-12-22"
issue: 01MAEK3D51Y4V0WK4FBMNTC7WH
scope:
  - src/lib/sw/**
  - src/service-worker/**
  - src/routes/+layout.svelte
---

The worker sends it, the app stores stale pages under it, and the layout looks up the open page with it. A message without a URL (old worker after a deploy) counts as the current page.
