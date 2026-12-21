---
type: decision
title: Shared form actions in requests-actions.ts
description: '`requestAction` (meal id plus optional note) is reused by /meals and /meals/[id].'
date: "2026-12-21"
issue: 01MABZ25MF1DC6QMTB990VB9XR
scope:
  - src/lib/server/requests-actions.ts
  - src/lib/server/plan-actions.ts
---

`removeRequestAction` and `assignRequestAction` serve /requests. `assignRequestAction` is also registered as `assignRequest` in `planActions`, so the week and day planner pages can use it from the picker.
