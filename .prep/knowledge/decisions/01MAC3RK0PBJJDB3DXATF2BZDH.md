---
type: decision
title: Rate limit rule and the e2e override
description: '`rateLimit` is `{ enabled: true, storage: ''memory'', window: 60, max: 100 }`, with the custom rule `''/sign-in/email''` at 5 per 60 s, and `advanced.ipAddress.ipAddressHeaders: [''x-real-ip'']`.'
date: "2026-12-21"
issue: 01MABZ23TXRT6AT5VKRKQ3HMBK
scope:
  - src/lib/server/auth.ts
  - src/lib/server/app.ts
  - src/env.ts
  - playwright.config.ts
---

`createAuth` takes a `signInRateLimit` option. `app.ts` sets its `max` from the new optional env var `SIGN_IN_RATE_LIMIT_MAX` (default 5); Playwright sets it to 1000.
