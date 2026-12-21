---
type: decision
title: The login action maps 422 to the "wrong credentials" message
description: The plugin's `/sign-in/username` returns 422 for a username that breaks the format rules, before it looks the user up.
date: "2026-12-21"
issue: 01MACD9DZQ4RYN45RHVZQSSWXG
scope:
  - src/routes/login/+page.server.ts
---

Such a user cannot exist, so the action shows the same German message as for 400/401.
