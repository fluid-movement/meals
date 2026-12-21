---
type: decision
title: CLI usage and lookups
description: '- **Lookup:** users are found with a drizzle query on `user.username` (no internal-adapter call), so every command except `list` takes the username and normalizes and validates it first.'
date: "2026-12-21"
issue: 01MACD9DZQ4RYN45RHVZQSSWXG
scope:
  - src/cli/index.ts
  - src/cli/commands.ts
---

- **Changed commands:** `resetPassword` and `deleteUser` now take `{ db, auth }`.
- **Usage text:** documents the username rules and that the display name defaults to the username.
- **Unchanged options:** `--household` and `--password-stdin` work as before.
