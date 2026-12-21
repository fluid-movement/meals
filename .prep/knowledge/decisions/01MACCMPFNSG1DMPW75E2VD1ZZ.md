---
type: decision
title: Test lives under src
description: The vitest `server` project only includes `src/**`, so the spec is in `src/lib/import-export/` and reads `skills/meal-import/examples/*.json`.
date: "2026-12-21"
issue: 01MABZ27CQ1PJ2DF9RE41EWB21
scope:
  - src/lib/import-export/skill-examples.spec.ts
---

It checks each example against `importFileSchema` and `agentFileSchema`.
