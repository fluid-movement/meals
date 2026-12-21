---
type: decision
title: Driver is `pg` (node-postgres) with drizzle-orm/node-postgres, not postgres.js
description: The current postgres.js release is 4.x.
date: "2026-12-21"
issue: 01MACFJ63VBZSEYC7GYBDP0K1Z
scope:
  - src/lib/server/db/*
---

drizzle-orm 0.45 was written against postgres.js 3, while `pg` 8 is the long-stable pairing. Drizzle's node-postgres session returns `date` and timestamp columns raw, so `date({ mode: 'string' })` stays `YYYY-MM-DD`. Pool size is 10 per app process, 4 per test file and 2 for the CLI.
