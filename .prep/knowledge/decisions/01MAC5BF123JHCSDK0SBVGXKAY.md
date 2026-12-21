---
type: decision
title: sort_order is renumbered to 0..n-1 after every write
description: New, moved and duplicated items go to the end of the target (date, slot).
date: "2026-12-21"
issue: 01MABZ25TX0VEKT8SY00NWPKYA
scope:
  - src/lib/server/plan.ts
---

After a move, delete or reorder, the affected group is renumbered, so there are no gaps or ties. Reorder swaps with the neighbour; at the edge it does nothing.
