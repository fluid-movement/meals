---
type: decision
title: 'The logout generation is checked twice: before put and after caches.open'
description: '`networkFirst` reads the generation when it starts and skips `put` if it has changed.'
date: "2026-12-21"
issue: 01MACG9D04V2JTPGGG3CYZBDMA
scope:
  - src/lib/sw/network-first.ts
  - src/service-worker/index.ts
---

The worker's `io.put` checks it again synchronously right after `caches.open`, because a clear can land between the two awaits. Otherwise a reopened cache would bring household data back. `clearDataCaches` increments it before deleting anything.
