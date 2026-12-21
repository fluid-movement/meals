---
type: decision
title: toggleLike is one atomic update
description: '`toggleLike(db, householdId, id)` runs `set liked = not liked` scoped by household and returns the new value, or undefined for a foreign or unknown meal.'
date: "2026-12-21"
issue: 01MABZ26323R3A11TE7TRXRNM9
scope:
  - src/lib/server/meals.ts
  - src/lib/server/like-action.ts
---

The reusable form action `toggleLikeAction` (field `id`) throws a 404 on undefined. Pages register it as `actions = { toggleLike: toggleLikeAction }`, so search can reuse it.
