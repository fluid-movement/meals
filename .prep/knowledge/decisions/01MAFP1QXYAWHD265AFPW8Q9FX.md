---
type: decision
title: The login form action is tested with app.ts replaced
description: The action takes its auth instance from `app.ts`, which reads the app's env.
date: "2026-12-22"
issue: 01MAFKTXFQBHH1GTHXAKRXQGSR
scope:
  - src/lib/server/auth.spec.ts
---

The spec replaces only that module with the instance on the test database; the action, Better Auth's handler, the rate limit and the database are real.
