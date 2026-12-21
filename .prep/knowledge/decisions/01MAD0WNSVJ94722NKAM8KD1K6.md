---
type: decision
title: CLI DB opening checks (PostgreSQL)
description: 'openExistingDb connects to DATABASE_URL and uses isMigrated: to_regclass must find public.user, public.household and drizzle.__drizzle_migrations, else it reports not migrated. It never creates or migrates, and does not compare against the journal, so a partially migrated DB passes.'
date: "2026-12-21"
scope:
  - src/cli/open-db.ts
supersedes:
  - 01MAC4H5K2V07C9JNPAEF5Q77X
---


