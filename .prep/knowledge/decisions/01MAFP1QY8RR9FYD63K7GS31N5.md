---
type: decision
title: The sliding session test covers the cookie too
description: A later `expires_at` alone does not keep anyone signed in, because the browser drops the cookie after 30 days.
date: "2026-12-22"
issue: 01MAFKTXFQBHH1GTHXAKRXQGSR
scope:
  - src/lib/server/auth.spec.ts
---

The test uses the `sveltekitCookies` plugin, as the app does, and checks that the cookie is set again.
