---
type: decision
title: '`seedUser` helper creates users through Better Auth''s internal adapter'
description: 'Sign-up is disabled even for `auth.api`, so the helper inserts a household and then calls `ctx.internalAdapter.createUser(…, { method: ''admin'' })` and `linkAccount` with `ctx.password.hash`.'
date: "2026-12-21"
issue: 01MABZ23TXRT6AT5VKRKQ3HMBK
scope:
  - src/lib/server/test/auth.ts
  - e2e/global-setup.ts
---

Both the unit tests and the Playwright global setup use it. The future user CLI can follow the same pattern.
