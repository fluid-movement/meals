---
type: decision
title: Extra injectable `timeoutMs`
description: '`FetchOptions` is `{ lookup, fetch, timeoutMs }`, and `timeoutMs` defaults to 8000.'
date: "2026-12-21"
issue: 01MABZ25ACNAYZ5D69CQV65GP9
scope:
  - src/lib/server/metadata.ts
---

I added it so the timeout path can be tested without waiting 8 s. One `AbortSignal.timeout` covers DNS, every hop and the body read.
