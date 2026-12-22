---
type: decision
title: Long user text wraps through one `wrap-anywhere` on `body`
description: '- `overflow-wrap` is inherited, so the rule reaches every label, heading, chip, dialog, sheet and portalled list, including ones added later.'
date: "2026-12-22"
issue: 01MAD1CY7J0SC1CDC9X4DB8N0W
scope:
  - src/routes/layout.css
---

Per-label classes had missed something in each earlier round.
- It is `anywhere`, not `break-word`, because only `anywhere` lowers the min-content size that flex and grid items are sized by.
- The seven `wrap-anywhere` classes from the previous round are removed as redundant. The structural parts stay: `grid-cols-1` on Dialog.Content, `min-w-0`, and the Select width cap.
- This replaces the previous report's decisions to set `wrap-anywhere` on Dialog, Sheet, Select, Command, the chips and PageHeader.
