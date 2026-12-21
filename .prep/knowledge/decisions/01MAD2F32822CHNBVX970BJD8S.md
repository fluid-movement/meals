---
type: decision
title: Partial data replies go to the page but are never stored; the canonical entry is refetched
description: '`isCompleteDataRequest` treats a mask as complete only if it is absent or matches `/^1+$/`.'
date: "2026-12-21"
issue: 01MACG9D04V2JTPGGG3CYZBDMA
scope:
  - src/lib/sw/network-first.ts
  - src/lib/sw/rules.ts
---

SvelteKit treats a missing digit as "skip" and the client always sends one digit per node, so an empty or shorter mask counts as partial. For a partial request the worker returns the network reply unchanged and, in `waitUntil`, fetches the normalized key and stores that. This follows the brief and changes recorded decision 01MACBBMZE09GJAV30GFG5J5YD ("Data requests … fetch the normalized key"). Data requests now fetch the browser's own request, and only background refreshes use the normalized key. That decision needs a superseding record.
