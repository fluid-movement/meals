---
type: decision
title: 'Vitest: template per run, a cloned DB per file, truncation before each test'
description: '- **Global setup** (server project only): creates `mi_tpl_<run>`, migrates it, closes its connection and provides its name.'
date: "2026-12-21"
issue: 01MACFJ63VBZSEYC7GYBDP0K1Z
scope:
  - src/lib/server/test/*
  - vite.config.ts
---

Teardown drops the template and every `mi_test_<run>_*`.
- **`useTestDb()`:** called once at the top of a spec. `beforeAll` clones the template. `beforeEach` truncates all public tables (skipped for the first test). `afterAll` drops the clone with `WITH (FORCE)`. Tests keep their old per-test isolation, and only one database is created per file.
- **Connection settings:** come from `TEST_DATABASE_URL`, defaulting to the compose db.
- **Postgres down:** the client project never touches Postgres. The server project fails in global setup with "Tests need Postgres: … Run `pnpm db:up`".
