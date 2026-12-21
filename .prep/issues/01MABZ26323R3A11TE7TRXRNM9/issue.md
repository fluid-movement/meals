---
title: Eaten history derived from the plan, last-had badge, heart likes
kind: code
parent: 01MABZ04C0MTJ7VEJSDR8CVVS5
depends_on:
  - 01MABZ25TX0VEKT8SY00NWPKYA
priority: high
---

No separate event table and no cooked check-off (see the domain decision): a planned_item dated today or earlier counts as eaten, including today. Skipped meals are corrected by deleting the planned item. Provide shared read helpers for 'last eaten', 'times eaten' and per-meal history (date, slot, note) computed from planned_item, used by meal detail, suggestions and the dashboard. Meal detail shows the history list and a 'zuletzt vor N Wochen' badge (archived meals keep showing their history). No streaks in this issue.

Likes: this issue owns the heart. One heart toggle per meal (meal.liked, shared by both users), a reusable like-button component and a toggleLike action, shown on meal list cards and the detail page. The search issue consumes them for the liked filter and its result cards. No per-person or per-occasion reactions. The meal id in toggleLike is verified against the caller's household.

## Open questions
