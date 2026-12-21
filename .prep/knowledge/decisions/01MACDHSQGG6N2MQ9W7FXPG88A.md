---
type: decision
title: Email stays as a synthetic `<username>@users.invalid`
description: Better Auth 1.7.31 core requires a unique, non-null `user.email`, and the username plugin only adds columns.
date: "2026-12-21"
issue: 01MACD9DZQ4RYN45RHVZQSSWXG
scope:
  - src/lib/server/username.ts
  - scripts/patch-auth-schema.js
---

The CLI and `seedUser` therefore store `placeholderAddress(username)`. `.invalid` is a reserved TLD, so the address can never be delivered. The value is never shown: `user list` prints the username, the name and the household. The patch script adds a comment on the generated `email` column that explains this.
