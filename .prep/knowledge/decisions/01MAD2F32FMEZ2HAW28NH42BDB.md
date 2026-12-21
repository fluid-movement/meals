---
type: decision
title: Registration and dev cleanup live in client.ts helpers
description: '`kit.serviceWorker: { register: false }` is set in `sveltekit({...})`.'
date: "2026-12-21"
issue: 01MACG9D04V2JTPGGG3CYZBDMA
scope:
  - src/lib/sw/client.ts
  - src/routes/+layout.svelte
  - vite.config.ts
---

The layout `onMount` calls `registerWorker()` when `!dev`, which is `navigator.serviceWorker.register('/service-worker.js')` with a catch, and calls `unregisterDevWorker()` otherwise. The dev reload flag (`meal-inspo:sw-dev-reload` in sessionStorage) is never cleared, so a tab reloads at most once per session and cannot loop.
