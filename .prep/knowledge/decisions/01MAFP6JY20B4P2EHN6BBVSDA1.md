---
type: decision
title: The one slot list is `SLOTS` in `plan-view.ts`
description: Client code can import it, so the schema, the history order and the import schema use it too.
date: "2026-12-22"
issue: 01MAFKTY18Q47CNP9JZKN04PRR
scope:
  - src/lib/plan-view.ts
  - src/lib/server/db/schema.ts
---

The database check is generated from it with the same text; `drizzle-kit generate` saw no difference there. The spec that compared the two lists is gone, because there is only one. This replaces the recorded decision "Slot list duplicated in a client-safe module, guarded by a test". A new slot now needs a migration for the check.
