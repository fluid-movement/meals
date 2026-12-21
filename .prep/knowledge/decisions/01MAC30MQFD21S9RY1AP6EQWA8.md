---
type: decision
title: Startup DB logic is a plain function `openAppDb({dataDir, allowEmptyDb, migrationsFolder, now})`
description: It takes no SvelteKit modules and the time is injected, so the unit tests can cover the refusal, creation, restart, snapshot and pruning logic directly.
date: "2026-12-21"
issue: 01MABZ1BW46E9GB9KXTYFV8GNX
scope:
  - src/lib/server/db/migrate.ts
  - src/lib/server/app.ts
---

`src/lib/server/app.ts` is the only place that reads `$app/env/private`. It holds the lazy `getDb()` and `getAuth()` singletons, and `getDb()` throws if it is called while `building`. Pending migrations are counted as journal entries minus rows in `__drizzle_migrations`. A DB that does not exist yet gets no snapshot. Snapshot names are `pre-migrate-YYYYMMDDTHHMMSSmmmZ.db`, so they sort by time, and pruning keeps the last 5.
