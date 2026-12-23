---
type: decision
title: Quick-create validates with `mealSchema.shape.name`
description: It refuses a blank or over-long name with the meal form's own sentence, through `error`.
date: "2026-12-23"
issue: 01MAFKTYJRBAZW401FW1W1WT2P
scope:
  - src/lib/server/plan-actions.ts
---

The now unused `de.plan.errors.nameRequired` is removed.
