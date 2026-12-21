---
type: decision
title: Extra check constraints on `meal.effort` (null or 1–3) and `planned_item.slot` (the enum)
description: The requirement says "effort int 1-3" and "slot text enum".
date: "2026-12-21"
issue: 01MABZ1BW46E9GB9KXTYFV8GNX
scope:
  - src/lib/server/db/schema.ts
---

Drizzle's text enum is type-only, so I enforced both in SQL too.
