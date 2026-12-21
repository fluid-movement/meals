---
type: decision
title: Indexes
description: Added `meal(household_id, archived_at)` and `meal_tag(household_id, tag_id)`.
date: "2026-12-21"
issue: 01MABZ2523GMZZG4XS02GHYJV0
scope:
  - src/lib/server/db/schema.ts
  - drizzle/0001_worried_tigra.sql
---

The migration was generated with `pnpm db:generate`. The 2000-meal test passes with margin.
