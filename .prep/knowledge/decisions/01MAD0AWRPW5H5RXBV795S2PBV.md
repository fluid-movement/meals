---
type: decision
title: 'Startup: migrate under an advisory lock in `init`; `getDb()` is lazy and connects on first query'
description: '- **`init`** is async: it validates env, then `await migrateAppDb()`.'
date: "2026-12-21"
issue: 01MACFJ63VBZSEYC7GYBDP0K1Z
scope:
  - src/hooks.server.ts
  - src/lib/server/app.ts
  - src/lib/server/db/migrate.ts
  - src/lib/server/env-check.ts
---

- Production checks `DATABASE_URL` (a postgres:// scheme), `BETTER_AUTH_SECRET` and `ORIGIN`; dev checks only `DATABASE_URL`.
  - `migrateDatabase` opens a single `pg.Client`, which fails fast with a credential-free message naming `pnpm db:up`. It takes `pg_advisory_lock(4820115337)`, runs drizzle's pg migrator and unlocks.
  - A rejected `init` exits the node process with code 1 (verified in the image).
- **Removed:** `openAppDb`, the snapshot, `ALLOW_EMPTY_DB`, `DATA_DIR` and pragmas.
- **`/healthz`** awaits `select 1` and returns 503 on failure.
- **CLI:** `openExistingDb(url)` checks reachability and `isMigrated` (`user`, `household`, `drizzle.__drizzle_migrations`) and never migrates.
