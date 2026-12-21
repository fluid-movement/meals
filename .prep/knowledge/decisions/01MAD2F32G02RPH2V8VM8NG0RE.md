---
type: decision
title: Worker wiring test with mocked $app modules
description: '`index.ts` only dispatches, so tests of the pure modules alone could not catch the mutation the brief requires (SWR restored in `index.ts`).'
date: "2026-12-21"
issue: 01MACG9D04V2JTPGGG3CYZBDMA
scope:
  - src/service-worker/index.spec.ts
---

The spec loads `index.ts` with `vi.mock` of `$app/service-worker`, `$app/manifest` and `$app/env`, and with stubbed `caches`, `fetch` and `Client`. It checks three things: network-first dispatch, cache fallback on a network error, and that a `CLEAR_DATA_CACHES` message during a request stops the store. It lives in `src/service-worker/`, so `tsc -p src/service-worker` checks it.
