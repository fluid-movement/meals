---
type: decision
title: New items must use a non-archived meal; existing items keep theirs
description: '`createPlannedItem` rejects archived meals (`invalid_meal`), which matches the picker.'
date: "2026-12-21"
issue: 01MABZ25TX0VEKT8SY00NWPKYA
scope:
  - src/lib/server/plan.ts
---

`move` and `duplicate` copy whatever meal the item already has, so items whose meal was archived later still render and can still be moved or copied.
