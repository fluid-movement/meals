---
type: decision
title: Meal thumbnail moves under the name on phones
description: With a thumbnail beside the name, like plus menu cannot leave the name 60% of a 343px row.
date: "2026-12-22"
issue: 01MACFTT1TP04MNENQJD03RW25
scope:
  - src/lib/components/meals/meal-list-item.svelte
---

Below `sm` the name spans the whole link (measured 66-67%), a real image sits small next to the meal facts, and the placeholder icon is hidden. From `sm` the layout is image left as before. Names now wrap instead of truncating.
