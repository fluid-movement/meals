---
type: decision
title: Requested meals filtering and exclusion
description: Requested meals are not scored.
date: "2026-12-21"
issue: 01MABZ26CJN844P74ZB09AHHJR
scope:
  - src/lib/server/suggest.ts
---

They are dropped when planned in [today, today+7], and when filters are active they must also match the filters. They are removed from the scored pool so they never appear twice. The loader reuses `searchMeals`, so its 200-result cap applies.
