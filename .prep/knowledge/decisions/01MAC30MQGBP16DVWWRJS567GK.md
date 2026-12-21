---
type: decision
title: '`/healthz` skips the Better Auth handle'
description: If the handle runs first, `getSession` hits the DB before the route does.
date: "2026-12-21"
issue: 01MABZ1BW46E9GB9KXTYFV8GNX
scope:
  - src/hooks.server.ts
  - src/routes/healthz/+server.ts
---

When the DB is down that would give a 500 instead of the required 503.
