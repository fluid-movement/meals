---
type: decision
title: Schema copy via the existing generator
description: '`pnpm schema:generate` now writes both `static/meal-inspo.schema.json` and `skills/meal-import/schema.json` (prettier runs on both), so no separate sync script is needed.'
date: "2026-12-21"
issue: 01MABZ27CQ1PJ2DF9RE41EWB21
scope:
  - scripts/generate-import-schema.ts
  - package.json
---

The spec also asserts the two files are equal.
