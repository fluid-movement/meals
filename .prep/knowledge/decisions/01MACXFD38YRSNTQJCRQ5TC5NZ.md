---
type: decision
title: '`Db` type is "db or transaction"; `AppDb` owns the pool'
description: '`Db = PgDatabase<NodePgQueryResultHKT, Schema>` accepts both the root db and a `tx`.'
date: "2026-12-21"
issue: 01MACFJ63VBZSEYC7GYBDP0K1Z
scope:
  - src/lib/server/db/index.ts
  - src/lib/server/**/*.ts
---

Data modules therefore compose inside transactions without casts: `assignRequest` calls `createPlannedItem(tx)`, and `quickCreateAndPlan` calls `createMeal(tx)`. Nested `transaction()` calls become savepoints. `AppDb` (`NodePgDatabase & { $client: pg.Pool }`) is what `createDb(url)` returns; close it with `db.$client.end()`.
