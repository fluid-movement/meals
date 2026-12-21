---
type: decision
title: 'Test speed: durability off in the compose db, clones dropped at teardown, worker cap, longer hook timeouts'
description: '- **What I profiled:** the gate''s 625 s run used only about 4% CPU, so the suite was waiting, not computing.'
date: "2026-12-21"
issue: 01MACFJ63VBZSEYC7GYBDP0K1Z
scope:
  - docker-compose.yml
  - src/lib/server/test/*
  - vite.config.ts
---

Sampling `pg_stat_activity` showed many `DROP DATABASE` sessions waiting on `CheckpointStart`/`CheckpointDone` and `CREATE DATABASE` waiting on `VersionFileSync`.
  - Each DROP DATABASE forces a checkpoint, with `fsync` on a loaded disk, and the checkpoints serialize all workers.
  - One clone (WAL_LOG strategy) takes about 37 ms on an idle server; FILE_COPY takes about 730 ms.
  - Each file opens one pool of at most 4 connections plus short admin connections. Pools are closed in `afterAll`. The template is created only in the global setup, once per run, never per worker.
- **Fixes:**
  - The compose `db` runs with `fsync=off`, `synchronous_commit=off`, `full_page_writes=off` and `max_connections=200`. These flags are local dev/test only and documented in the compose file and README; Coolify production is unaffected.
  - `useTestDb()` no longer drops its clone in `afterAll`. The global teardown drops all `mi_test_<run>_*` clones and the template at the end.
  - `maxWorkers` is `max(2, min(6, cores - 1))` (root config, because Vitest requires one value per `sequence.groupOrder`).
  - The server project has `hookTimeout` 60 s and `testTimeout` 30 s.
  - The CLI bundle test keeps its 60 s timeout. Its esbuild bundle and run take about 0.45 s, so it does not need caching.
- **Timings:**
  - Before, the server project alone: 14–17 s at load about 4–7, 899 s at load about 20–28 (failed), and the gate's 625 s with timeouts.
  - After, the full `pnpm test:unit --run` (33 files, 471 tests): 5.4 s at load about 3.7, and 7.4 s with 16 extra busy-loop processes on 10 cores (load about 8–11). Neither run had failures.
  - e2e: 3 passed in 6.5 s at load about 10.7.
  - `pnpm check` and `pnpm lint`: clean.
- **Leaked databases:** none after the runs. Only `mi_e2e_2f48df4b21` remains, which is recreated each e2e run. A crashed run would leave `mi_test_*`/`mi_tpl_*` behind; `pnpm db:reset` clears them. There is no automatic stale cleanup, because another worktree's concurrent run could own them.
- **Compose container recreated:** the `db` container was recreated with the new command flags. The volume `pgdata` was kept.
