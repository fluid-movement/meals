---
type: decision
title: '`user.username` is NOT NULL, done by the patch script'
description: The plugin declares `username` optional (`text("username").unique()`).
date: "2026-12-21"
issue: 01MACD9DZQ4RYN45RHVZQSSWXG
scope:
  - scripts/patch-auth-schema.js
---

It is the only login identifier, so `scripts/patch-auth-schema.js` now applies three replacements: the household_id FK (unchanged), `username` → `.notNull().unique()`, and the email comment. Each replacement still fails loudly when its line is missing. Running `pnpm auth:schema` a second time gives an identical file.
