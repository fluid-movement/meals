---
type: decision
title: No /api/auth endpoint is reachable over HTTP
description: Everything under /api/auth answers 404; login runs inside the process through a form action. Default, not confirmed by the user (O6).
date: "2026-12-22"
issue: 01MAFKTXFQBHH1GTHXAKRXQGSR
scope:
  - src/lib/server/auth*.ts
  - src/lib/server/route-guard.ts
supersedes:
  - 01MAC3RK0NS818RJ5T23SN3C44
  - 01MAC3RK0PC8Z86DM0ZJV647GZ
---

Nothing in the app calls `/api/auth` over HTTP: login is a form action that calls Better Auth's handler inside the process, logout is `/logout`. Two lists guarded endpoints that nobody uses, and one of them had already drifted from the library.

- `/api/auth` and everything below it is 404, before the session lookup.
- The rate limit stays, because the login still goes through the handler. Sign-up stays disabled.
- I4 now reads: no `/api/auth` endpoint is reachable over HTTP.

Default, not confirmed by the user (O6). If they say no: the short allowlist returns, the deny list does not.
