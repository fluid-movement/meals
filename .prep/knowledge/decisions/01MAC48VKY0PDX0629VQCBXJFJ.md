---
type: decision
title: '`archiveMeal` takes `now` and keeps the first `archived_at`'
description: '- The clock is injected so tests are deterministic; the route passes `new Date()`.'
date: "2026-12-21"
issue: 01MABZ24GCWWPQQN4QVS6XH7Y7
scope:
  - src/lib/server/meals.ts
---

- The open `requested_meal` rows are deleted in the same transaction even if the meal was already archived.
- A test with a SQLite trigger that aborts the delete proves the archive rolls back.
