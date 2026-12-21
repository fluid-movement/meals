---
type: decision
title: minPasswordLength added to Better Auth options
description: '`createAuth` had no `minPasswordLength` (Better Auth default is 8).'
date: "2026-12-21"
issue: 01MABZ246D0NJ3M1V8D0S6S24R
scope:
  - src/lib/server/auth.ts
---

I added the exported constant `MIN_PASSWORD_LENGTH = 12` to `emailAndPassword`, and the CLI checks the same constant, as the brief asks.
