---
type: decision
title: Username rules live in one module, shared by the plugin, the CLI and the test seeders
description: '`normalizeUsername` (trim, then lowercase), `isValidUsername` (3-32 characters of `[a-z0-9_.-]`, checked after normalization) and `placeholderAddress`.'
date: "2026-12-21"
issue: 01MACD9DZQ4RYN45RHVZQSSWXG
scope:
  - src/lib/server/username.ts
  - src/lib/server/auth.ts
  - src/cli/commands.ts
---

The plugin gets these as `usernameNormalization` and `usernameValidator`, with `validationOrder.username = 'post-normalization'` and min/max 3/32. The CLI validates with the same functions, so its errors are clear `CliError`s and not Better Auth's English API errors.
