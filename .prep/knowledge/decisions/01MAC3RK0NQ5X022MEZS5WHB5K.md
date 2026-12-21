---
type: decision
title: The auth hook lives in `auth-handle.ts`, separate from `hooks.server.ts`
description: '`createAuthHandle(getAuth)` imports no `$app/*` modules, so vitest runs the real hook against a temp DB and a real auth instance.'
date: "2026-12-21"
issue: 01MABZ23TXRT6AT5VKRKQ3HMBK
scope:
  - src/lib/server/auth-handle.ts
  - src/hooks.server.ts
---

The tests cover the redirect, the expired session, the allowlist 404s and the `locals.user.household_id` value. `hooks.server.ts` only composes it: `sequence(handleToday, auth)`, with the auth step skipped while building.
