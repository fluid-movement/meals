---
type: decision
title: Request note is only stored for a new request
description: '`requestMeal` uses INSERT ...'
date: "2026-12-21"
issue: 01MABZ25MF1DC6QMTB990VB9XR
scope:
  - src/lib/server/requests.ts
---

ON CONFLICT DO NOTHING and returns `'created'`, `'exists'` or `'invalid_meal'`. A duplicate keeps the first request unchanged, with no note appended. Notes are trimmed, capped at 500 characters, and empty becomes null. Archived meals and meals of another household return `'invalid_meal'`.
