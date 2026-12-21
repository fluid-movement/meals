---
type: finding
title: Pre-migration snapshot still exists in code
description: '`src/lib/server/db/migrate.ts` still snapshots to `DATA_DIR/backups/pre-migrate-*.db` (it keeps 5) before pending migrations, and docs/deploy.md mentions it.'
date: "2026-12-21"
issue: 01MACE9ZQZZ10A41K2S9E50JXZ
---

So the README states it as the brief asked, even though the app-level backup code was removed.
