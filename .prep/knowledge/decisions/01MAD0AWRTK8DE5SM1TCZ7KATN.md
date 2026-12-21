---
type: decision
title: Perf spec analyzes after its bulk load
description: '"2000 meals within 100 ms" failed at 150–250 ms.'
date: "2026-12-21"
issue: 01MACFJ63VBZSEYC7GYBDP0K1Z
scope:
  - src/lib/server/search.spec.ts
---

The cause was not the query: freshly bulk-loaded tables have no statistics, so the planner picks nested loops. Measured in a scratch db, the same query took 248 ms before ANALYZE and 8 ms after. Extending the `meal_tag` index made the unanalyzed case worse (1.7 s). The test now runs `analyze meal, meal_tag` after its insert, with a comment. This is the only behavioural test change beyond the async conversion and the new folding.
