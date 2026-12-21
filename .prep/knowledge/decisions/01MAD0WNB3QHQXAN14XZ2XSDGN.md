---
type: decision
title: 'Startup DB logic: migrateAppDb applies migrations under an advisory lock, fails fast'
description: src/lib/server/app.ts is the only place reading $app/env/private; getDb() is a lazy pool and throws while building. migrateAppDb() (called from hooks.server.ts) runs drizzle migrations via migrateDatabase in db/migrate.ts under a Postgres advisory lock so concurrent starts migrate once, and throws a credential-free message if unreachable. The snapshot/pruning/openAppDb/allowEmptyDb logic was removed with SQLite.
date: "2026-12-21"
scope:
  - src/lib/server/db/migrate.ts
  - src/lib/server/app.ts
supersedes:
  - 01MAC30MQFD21S9RY1AP6EQWA8
---


