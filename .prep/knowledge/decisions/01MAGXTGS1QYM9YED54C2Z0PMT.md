---
type: decision
title: Unsent search text is found by comparing parsed filters
description: '`isUnsent` replaces the earlier comparison with the raw address parameter.'
date: "2026-12-23"
issue: 01MAFKTZZD59R8ZKQTZSFV6A6S
scope:
  - src/lib/sw/client.svelte.ts
---

It puts the field's value into the address and asks whether the filters differ, with the parser the page itself uses. So `?q=%20lin`, `?q=lin%20` and `?maxMinutes=030` count as untouched, and a cleared field counts as unsent.
