---
type: finding
title: The knowledge base still holds SQLite-era decisions that this change supersedes
description: I did not edit `.prep` (the brief forbids it), so the knowledge updates are left to you.
date: "2026-12-21"
issue: 01MACFJ63VBZSEYC7GYBDP0K1Z
---

These conflict with the code now:
- Startup `openAppDb` (01MAC30MQFD21S9RY1AP6EQWA8).
- Backups infra-level via the Coolify volume, which keeps the snapshot and `ALLOW_EMPTY_DB` (01MACE2D9A7FGACECAP871CTJS).
- The VACUUM INTO backup (01MACD1A4FFHGT8K2EJ4MJGNJ5).
- The Playwright webServer/ALLOW_EMPTY_DB decision (01MAC30MQGQDPXWM9VVK5GDE04) and its finding (01MAC30MQG8TAFYXVJP20YGS1J), now solved by the project webServer.
- CLI DB opening checks (01MAC4H5K2V07C9JNPAEF5Q77X): same three tables, now via `to_regclass`.
- "link nulls references…", which relied on `foreign_keys = ON` (01MAC4H5K3RPWMYA2473SN0816): FKs are always enforced in Postgres.
- The stack decision on better-sqlite3 and Node 24 (01MAC1AT9ETCBBBTNWP669QQAY): Node 24 stays pinned, but the reason is no longer better-sqlite3 binaries.
- The "pre-migration snapshot still exists" finding (01MACEN2ZRFFEE21FK9ESC7ZWK).
