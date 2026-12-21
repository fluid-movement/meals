---
type: decision
title: Tag breakdown is grouped by category
description: Eaten items in the last 90 days are counted per tag, once for each of the meal's tags.
date: "2026-12-21"
issue: 01MABZ26TW28K4GQS62FS2J90Y
scope:
  - src/lib/stats.ts
---

Groups are by tag category, with the uncategorised group last, and at most 6 tags per group. This covers "e.g. by Küche".
