---
type: decision
title: 'Order inside the hook: allowlist first, then the session lookup'
description: The brief lists session lookup first.
date: "2026-12-21"
issue: 01MABZ23TXRT6AT5VKRKQ3HMBK
scope:
  - src/lib/server/auth-handle.ts
---

I check `routeAccess` first, so that blocked `/api/auth/*` paths (404), allowlisted auth endpoints (straight to `auth.handler`), `/healthz` and static assets never hit the DB. The session is looked up for `/login`, `/logout` and protected routes. A protected route without a session throws `redirect(303, loginUrl(url))`. SvelteKit turns that into a JSON redirect for `__data.json` requests.
