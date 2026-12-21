---
type: decision
title: Helpers live in src/lib/stats.ts, queries in server/stats.ts
description: The helpers are pure and take fixture rows plus an injected `today`.
date: "2026-12-21"
issue: 01MABZ26TW28K4GQS62FS2J90Y
scope:
  - src/lib/stats.ts
  - src/lib/server/stats.ts
---

`loadStats` does three household-scoped queries (eaten items joined to meals, meals, meal tags with category) and derives last-eaten in memory. I did not reuse `lastEaten`/`timesEaten` from history.ts because the helpers need eaten-item rows with names and dates, and one query serves every section.
