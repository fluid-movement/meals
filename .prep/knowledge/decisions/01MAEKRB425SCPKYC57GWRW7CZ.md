---
type: decision
title: Plan writes serialize on a per-household advisory lock (changes 01MACXFD3GQRES7V9NSRR11CPQ)
description: Every transaction that writes `planned_item` takes `lockPlan` before any row lock or read it relies on; `archiveMeal` takes it too.
date: "2026-12-22"
issue: 01MAEK3D2GYKK1AS1NS108BYFP
scope:
  - src/lib/server/plan.ts
  - src/lib/server/requests.ts
  - src/lib/server/meals.ts
  - src/lib/server/import.ts
  - src/lib/server/locks.ts
  - src/cli/commands.ts
---

Lock order is import, then plan. The existing `FOR UPDATE` in `getItemRow` stays (redundant but harmless). Backup restore takes it for dry runs too.
