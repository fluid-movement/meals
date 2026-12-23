---
type: decision
title: nosniff is tested end to end, not in a unit spec
description: SvelteKit's `sequence()` needs its internal request store and throws when called from Vitest.
date: "2026-12-22"
issue: 01MAFKTXFQBHH1GTHXAKRXQGSR
scope:
  - src/hooks.server.ts
---

`handleError` can be imported and has a unit spec.
