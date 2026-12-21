---
type: decision
title: Strip shows scored meals only
description: The planner loaders pass the top 4 scored meals, not requested ones, because the picker already has a Wünsche section above the strip.
date: "2026-12-21"
issue: 01MABZ26CJN844P74ZB09AHHJR
scope:
  - src/routes/plan/**
  - src/lib/components/plan/plan-board.svelte
---

The strip is a form that posts `meal_id` to `/plan`. In the empty day view it plans for dinner on that day. In the picker it uses the picker's date and slot. The empty day view shows the strip only on the day page with no items. It does not use the assign sheet.
