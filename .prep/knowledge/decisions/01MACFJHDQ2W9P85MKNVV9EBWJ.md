---
type: decision
title: Database is PostgreSQL everywhere (compose locally, Coolify in production)
description: 'User decision: the app uses PostgreSQL, not SQLite, so live and local share one stack and Coolify''s native scheduled database backups apply; also enables unaccent/pg_trgm search as the library grows. Done before first deployment so no data migration; migrations are regenerated. Local dev: pnpm dev on the host against a docker compose Postgres; tests and e2e use real Postgres with a template database cloned per test file (no PGlite, never mocked). SQLite-specific startup machinery (WAL, ALLOW_EMPTY_DB, pre-migrate snapshot, DATA_DIR volume) is removed. Supersedes the SQLite stack and testing decisions.'
date: "2026-12-21"
issue: 01MACFJ63VBZSEYC7GYBDP0K1Z
scope:
  - '**'
supersedes:
  - 01MAC1VJGXN9NGFQ5WNQR30XP7
---


