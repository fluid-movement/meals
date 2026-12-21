---
type: decision
title: Assign runs plan.ts inside the outer transaction
description: '`assignRequest` calls `createPlannedItem(tx as unknown as Db, ...)` inside its own `db.transaction`.'
date: "2026-12-21"
issue: 01MABZ25MF1DC6QMTB990VB9XR
scope:
  - src/lib/server/requests.ts
---

plan.ts opens a nested transaction, which better-sqlite3 turns into a savepoint. The cast is needed because plan.ts only types `Db`. Failures from plan.ts return before the request is deleted. A throw rolls back both. A trigger-based test covers the rollback.
