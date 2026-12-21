---
type: decision
title: e2e design choices
description: '- `e2e/sw.ts` holds `login`, `expectControlled` (await `ready`, assert a controller, reload once if missing), `dataCaches` and `cachedPaths`.'
date: "2026-12-21"
issue: 01MACG9D04V2JTPGGG3CYZBDMA
scope:
  - e2e/golden-path.e2e.ts
  - e2e/sw-freshness.e2e.ts
  - e2e/sw.ts
---

- Golden path warms `/meals` and `/requests` first, so the cached pages are the ones being checked.
- It uses a unique suffix per run and counts only its own rows and plan items.
- It reads the import dry-run meal count through `GET /settings/data/export?kind=meals`, not from markup.
- An init-script MutationObserver records in sessionStorage whether the stale banner text ever appears, and the test asserts it never did.
- The plan picker click is scoped to the "Gerichte" section, because the "Wiederentdecken" strip can offer the same meal.
- The offline test waits until `/meals`, `/meals/__data.json` and `/plan/__data.json` are in the data cache before going offline. It checks that the banner disappears within 1 s on the next online client navigation, then checks the offline page on unvisited `/tags`.
