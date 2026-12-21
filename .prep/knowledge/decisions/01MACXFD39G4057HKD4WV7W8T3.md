---
type: decision
title: Timestamps are timestamptz mapped to `Date`, with an app-side default
description: '- **App tables:** every timestamp is `timestamp({ withTimezone: true, mode: ''date'' })` with both `.defaultNow()` (for raw SQL) and `$defaultFn(() => new Date())`.'
date: "2026-12-21"
issue: 01MACFJ63VBZSEYC7GYBDP0K1Z
scope:
  - src/lib/server/db/schema.ts
  - src/lib/server/db/household.schema.ts
  - scripts/patch-auth-schema.js
---

Inside one Postgres transaction `now()` is constant. The JS default keeps the millisecond order that `created_at` tie-breaks rely on.
- **Better Auth tables:** `patch-auth-schema.js` now also rewrites every generated `timestamp("x")` to timestamptz (mode `date`). It fails loudly if it finds none.
