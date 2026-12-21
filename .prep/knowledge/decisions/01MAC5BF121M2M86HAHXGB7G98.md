---
type: decision
title: Quick-create validates before creating the meal
description: '`quickCreateAndPlan` checks the target, the name (through `mealSchema`) and the cook first.'
date: "2026-12-21"
issue: 01MABZ25TX0VEKT8SY00NWPKYA
scope:
  - src/lib/server/plan.ts
---

Only then does it call the meals module's `createMeal` and insert the item. `createMeal` opens its own transaction, and better-sqlite3 cannot nest one inside an outer drizzle transaction. Doing the checks first means a rejected request creates no meal, and this is tested.
