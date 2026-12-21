---
type: decision
title: plan.ts returns result objects, not booleans or exceptions
description: 'Every write returns `{ ok: true, id } | { ok: false, reason: ''not_found'' | ''invalid_target'' | ''invalid_meal'' | ''invalid_cook'' }`.'
date: "2026-12-21"
issue: 01MABZ25TX0VEKT8SY00NWPKYA
scope:
  - src/lib/server/plan.ts
  - src/lib/server/plan-actions.ts
---

The reason maps directly to a German message in `de.plan.errors`, and 404 vs 400 is decided in `plan-actions.ts`. Requests, search and suggestions can reuse `createPlannedItem` and get the same household checks.
