---
type: decision
title: '`/sign-in/username` replaces `/sign-in/email` everywhere'
description: '- **Allowlist:** route-guard now allows `/sign-in/username`.'
date: "2026-12-21"
issue: 01MACD9DZQ4RYN45RHVZQSSWXG
scope:
  - src/lib/server/auth.ts
  - src/lib/server/route-guard.ts
  - src/lib/server/sign-in.ts
---

- **Disabled paths:** `/sign-in/email` and `/is-username-available` are added to `DISABLED_AUTH_PATHS`.
- **Rate limit:** the custom rule is keyed on `/sign-in/username`, still 5 per 60 s. The test still sees `[401×5, 429]`.
- **emailAndPassword:** stays enabled for `disableSignUp` and `minPasswordLength`, but its sign-in endpoint is disabled.

`signInViaHandler` now takes `{ username, password }`.
