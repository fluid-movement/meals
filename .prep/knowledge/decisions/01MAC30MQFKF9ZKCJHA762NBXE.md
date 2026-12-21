---
type: decision
title: 'Migrations folder: `MIGRATIONS_DIR` env, else `<cwd>/drizzle`'
description: The Dockerfile sets `MIGRATIONS_DIR=/app/drizzle` explicitly.
date: "2026-12-21"
issue: 01MABZ1BW46E9GB9KXTYFV8GNX
scope:
  - src/lib/server/db/migrate.ts
  - Dockerfile
  - src/env.ts
---

Dev, the tests and `node build` run from the repo root, where the cwd fallback works. I added `MIGRATIONS_DIR` to `src/env.ts` as an optional variable.
