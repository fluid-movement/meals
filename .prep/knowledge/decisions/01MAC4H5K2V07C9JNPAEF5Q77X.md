---
type: decision
title: DB opening checks
description: The file must exist (checked before `createDb`, because better-sqlite3 would create it).
date: "2026-12-21"
issue: 01MABZ246D0NJ3M1V8D0S6S24R
scope:
  - src/cli/open-db.ts
---

The `user`, `household` and `__drizzle_migrations` tables must exist, otherwise the CLI reports "not migrated". It does not compare against the journal, so a partially migrated DB passes.
