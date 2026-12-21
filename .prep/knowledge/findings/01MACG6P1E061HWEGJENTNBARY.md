---
type: finding
title: How to tell dev-only HMR quirks from real bugs
description: "1."
date: "2026-12-21"
issue: 01MACF4H3V5G146HCSZTHZZY3N
---

DevTools > Application > Service Workers: if `service-worker.js` is listed, tick "Bypass for network" or Unregister, then also clear Cache Storage (`data-*`). If the stale UI is gone, it is Bug 1/2, not HMR.
2. Run Playwright/Chrome with SW blocked to prove it (what I did).
3. Network tab: a `__data.json` row marked "(ServiceWorker)" right after an action is the stale response.
4. A true HMR problem shows a Vite overlay or a full reload loop, or a component whose own `$state` survived an edit. Reloading fixes HMR state issues but not stale SW data; stale SW data also survives a hard reload only with "Disable cache" off... the SW sits in front of the HTTP cache, so use Unregister.
