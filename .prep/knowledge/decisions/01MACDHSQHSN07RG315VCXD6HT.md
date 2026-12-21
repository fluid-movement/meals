---
type: decision
title: 'Plugin options: `displayUsername: false`, `immutableUsername: true`'
description: The display name is the core `name` column, which defaults to the username in the CLI, so there is no `display_username` column.
date: "2026-12-21"
issue: 01MACD9DZQ4RYN45RHVZQSSWXG
scope:
  - src/lib/server/auth.ts
---

`immutableUsername` is a third layer behind the route-guard allowlist and `disabledPaths` (`/update-user`).
