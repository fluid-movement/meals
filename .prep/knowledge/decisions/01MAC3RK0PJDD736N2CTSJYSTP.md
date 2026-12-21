---
type: decision
title: Login is a form action that forwards to `auth.handler`
description: '`signInViaHandler` builds a JSON POST to `/api/auth/sign-in/email` with the same origin.'
date: "2026-12-21"
issue: 01MABZ23TXRT6AT5VKRKQ3HMBK
scope:
  - src/lib/server/sign-in.ts
  - src/routes/login/+page.server.ts
---

It forwards only `x-real-ip` and `user-agent` from the browser request. This keeps the rate limiter, `disabledPaths` and the origin check in force. `copyAuthCookies` copies the `Set-Cookie` headers onto `event.cookies`. The plugin skips handler (`router`) calls, so this copy is needed.

The login form works without JS and is enhanced through `fromAction(enhance, …)`, because Svelte 5 marks `use:` as deprecated. Status mapping:
- 429 → the "too many attempts" message
- 400/401 → "invalid email or password"
- other errors → a generic failure message

A signed-in user who opens `/login` is redirected to the safe return-to.
