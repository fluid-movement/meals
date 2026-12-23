---
type: decision
title: The /api/auth spec asserts that Better Auth is never asked, not only the status
description: Better Auth itself answers 404 to some of these requests (wrong method, unknown path).
date: "2026-12-22"
issue: 01MAFKTXFQBHH1GTHXAKRXQGSR
scope:
  - src/lib/server/auth.spec.ts
---

A status check alone would stay green if such a path were passed on, so the spec also checks that `getAuth` was not called.
