---
type: decision
title: Slot list duplicated in a client-safe module, guarded by a test
description: Client code cannot import `$lib/server/db/schema`, so `SLOTS` lives in `plan-view.ts`.
date: "2026-12-21"
issue: 01MABZ25TX0VEKT8SY00NWPKYA
scope:
  - src/lib/plan-view.ts
  - src/lib/server/db/schema.ts
---

A test asserts it equals the schema's `slots`.
