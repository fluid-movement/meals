---
type: decision
title: Reorder lives in the item sheet and keeps the sheet open
description: '`plan-board` works out the open item''s `position` ({index, count}) from the fresh `items` and passes it to the sheet.'
date: "2026-12-21"
issue: 01MACF3WDS2QAQSMDATJ6AGNB7
scope:
  - src/lib/components/plan/item-sheet.svelte
  - src/lib/components/plan/plan-board.svelte
---

The sheet shows "Nach oben" and "Nach unten" as 44px outline buttons with visible German labels and lucide arrows, only when the slot holds more than one item. They post silently to `/reorder`. The sheet stays open so an item can move several places, and the buttons disable at the ends as the data refreshes. The seed-on-open block is untouched. `day-card` lost its reorder forms and its `actionPrefix` prop.
