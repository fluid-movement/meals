---
type: decision
title: Row locks and an import lock replace SQLite's serialized writers
description: SQLite serialized all write transactions; Postgres READ COMMITTED does not.
date: "2026-12-21"
issue: 01MACFJ63VBZSEYC7GYBDP0K1Z
scope:
  - src/lib/server/import.ts
  - src/lib/server/plan.ts
  - src/lib/server/requests.ts
  - src/lib/server/tags.ts
  - src/lib/server/meals.ts
---

- **Import:** `runImport` takes `pg_advisory_xact_lock(hashtext('import'), hashtext(householdId))`, so a double submit cannot create duplicate meals.
- **Row locks:** the read-then-write paths lock the row they read with `FOR UPDATE`/`FOR SHARE`. These are planner item reads, request assign, tag rename/merge, archive and request.
- **Unique inserts:** `createTag` and `createCategory` use `on conflict do nothing` and re-read the row that won.
- **Transactions:** tag merge uses `insert … select … on conflict do nothing`. Exports read inside a `repeatable read, read only` transaction. `applyPickedTags` stays outside a transaction, as before.
