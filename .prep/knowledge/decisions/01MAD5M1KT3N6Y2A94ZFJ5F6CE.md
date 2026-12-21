---
type: decision
title: Week grid columns are at least 12.5rem, not 11rem
description: From `lg` the grid is `repeat(auto-fit, minmax(12.5rem, 1fr))`.
date: "2026-12-21"
issue: 01MACF3WDS2QAQSMDATJ6AGNB7
scope:
  - src/lib/components/plan/plan-board.svelte
---

At 11rem, an item's name box would be about 120px (176 minus 32 padding, 2 border and 24 row padding), which misses the 140px criterion. At 12.5rem the narrowest measured box is 161px, and all seven columns appear at 1920px. Below `lg` it is still 1 column, then 2 from `sm`. Slot headings now wrap (`break-words`) instead of truncating.
