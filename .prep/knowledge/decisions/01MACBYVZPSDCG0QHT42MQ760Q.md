---
type: decision
title: PinnedAgent exposes the vetted address
description: '`PinnedAgent extends undici Agent` with `connect.lookup = pinnedLookup(address, family)`.'
date: "2026-12-21"
issue: 01MABZ25ACNAYZ5D69CQV65GP9
scope:
  - src/lib/server/metadata.ts
---

It handles both the `all: true` and the single-address callback forms. Each hop gets a fresh agent, which is destroyed afterwards. Tests check the injected-fetch dispatcher's `.address` against the injected resolver's answer. A separate test uses a real local server and an unresolvable `.invalid` hostname to prove the connection goes to the pinned IP.
